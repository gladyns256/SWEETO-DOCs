import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  revokedReason?: 'another_device';
  revokedAt?: string;
}

interface AuthStoreData {
  users: StoredUser[];
  sessions: StoredSession[];
}

export interface WorkspaceSnapshot {
  updatedAt: string;
  locale: 'en' | 'fr';
  documents: unknown[];
  activeDocId: string;
  letters: unknown[];
  activeLetterId: string;
  localExtractedTemplates: unknown[];
  ownerTokensMap: Record<string, string>;
  profileDefaults: Record<string, unknown>;
  proUnlocked: boolean;
  planTier?: 'free' | 'pro' | 'yearly';
  uploadCount: number;
  dailyUploads?: { date: string; count: number };
  monthlyExtracts?: { month: string; count: number };
  paidExportIds: string[];
}

export interface StoredCommunityTemplate {
  id: `extracted_${string}`;
  kind: 'cv' | 'letter';
  name: string;
  description: string;
  createdAt: string;
  createdById: string;
  createdByName: string;
  isCommunity: true;
  layout: string;
  letterLayout?: string;
  sidebarWidth: string;
  headerSurface: string;
  sidebarSurface: string;
  accentSurface: string;
  headerAlign: 'left' | 'center';
  headingFont: string;
  sectionStyle: string;
  photoShape: string;
  sidebarSections: string[];
  density: string;
  ownerTokenHash: string;
}

export interface StorageHealthStatus {
  mode: 'supabase' | 'local-fallback';
  supabaseConfigured: boolean;
  supabaseUrl: string | null;
  tablesReady: boolean;
  missingTables: string[];
  lastError: string | null;
  checkedAt: string;
}

const REQUIRED_TABLES = [
  'sweeto_users',
  'sweeto_sessions',
  'sweeto_workspaces',
  'sweeto_community_templates',
] as const;

const REVOKED_TOMBSTONE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_COMMUNITY_TEMPLATES = 200;
const ACCOUNT_ID_PATTERN = /^VL-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const REPROBE_INTERVAL_MS = 30_000;

export class DuplicateEmailError extends Error {
  constructor() {
    super('An account with this email already exists.');
    this.name = 'DuplicateEmailError';
  }
}

function cleanEnv(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

function resolveSupabaseConfig(): { url: string | null; secretKey: string | null } {
  const projectRef = cleanEnv(process.env.SUPABASE_PROJECT_REF);
  const explicitUrl = cleanEnv(process.env.SUPABASE_URL);
  const url = explicitUrl || (projectRef ? `https://${projectRef}.supabase.co` : '');
  const secretKey = cleanEnv(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  if (!url || !secretKey) {
    return { url: url || null, secretKey: null };
  }
  return { url, secretKey };
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export class PersistenceStore {
  private readonly dataDir: string;
  private readonly usersFile: string;
  private readonly workspacesDir: string;
  private readonly communityFile: string;

  private readonly supabaseUrl: string | null;
  private readonly client: SupabaseClient | null;

  private tablesReady = false;
  private missingTables: string[] = [];
  private lastError: string | null = null;
  private lastProbeAt = 0;
  private checkedAt = new Date().toISOString();

  constructor(baseDir: string) {
    this.dataDir = process.env.VERCEL
      ? path.join(os.tmpdir(), 'sweeto-docs-data')
      : path.resolve(baseDir, '.data');
    this.usersFile = path.join(this.dataDir, 'users.json');
    this.workspacesDir = path.join(this.dataDir, 'workspaces');
    this.communityFile = path.join(this.dataDir, 'community_templates.json');

    const { url, secretKey } = resolveSupabaseConfig();
    this.supabaseUrl = url;
    this.client =
      url && secretKey
        ? createClient(url, secretKey, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          })
        : null;
  }

  async init(): Promise<StorageHealthStatus> {
    const status = await this.probeSupabase(true);
    if (status.mode === 'supabase') {
      console.log(`[Storage] Connected to Supabase Postgres (${status.supabaseUrl})`);
    } else if (status.supabaseConfigured) {
      const reason =
        status.missingTables.length > 0
          ? `missing tables: ${status.missingTables.join(', ')} — run supabase/schema.sql in Supabase SQL Editor`
          : status.lastError || 'Supabase unreachable';
      console.warn(`[Storage] Supabase configured (${status.supabaseUrl}) but using local .data/ fallback (${reason}).`);
    } else {
      console.log('[Storage] Using local .data/ JSON storage (set SUPABASE_URL & SUPABASE_SECRET_KEY to enable Supabase).');
    }
    return status;
  }

  async getHealth(forceRefresh = false): Promise<StorageHealthStatus> {
    if (forceRefresh || (this.client && !this.tablesReady && Date.now() - this.lastProbeAt > REPROBE_INTERVAL_MS)) {
      return this.probeSupabase(true);
    }
    return this.buildHealthSnapshot();
  }

  private buildHealthSnapshot(): StorageHealthStatus {
    return {
      mode: this.client && this.tablesReady ? 'supabase' : 'local-fallback',
      supabaseConfigured: Boolean(this.client),
      supabaseUrl: this.supabaseUrl,
      tablesReady: this.tablesReady,
      missingTables: [...this.missingTables],
      lastError: this.lastError,
      checkedAt: this.checkedAt,
    };
  }

  private async probeSupabase(force = false): Promise<StorageHealthStatus> {
    if (!this.client) {
      this.tablesReady = false;
      this.missingTables = [];
      this.lastError = null;
      this.checkedAt = new Date().toISOString();
      return this.buildHealthSnapshot();
    }

    if (!force && Date.now() - this.lastProbeAt < REPROBE_INTERVAL_MS) {
      return this.buildHealthSnapshot();
    }

    this.lastProbeAt = Date.now();
    this.checkedAt = new Date().toISOString();

    const wasReady = this.tablesReady;
    const missing: string[] = [];
    let firstError: string | null = null;

    await Promise.all(
      REQUIRED_TABLES.map(async (table) => {
        try {
          const { error, status } = await this.client!.from(table).select('*').limit(0);
          if (error || status === 404) {
            if (status === 404 || isMissingTableError(error)) {
              missing.push(table);
            } else if (!firstError) {
              firstError = `${error?.code || status || 'ERR'}: ${error?.message || 'Supabase request failed'}`;
            }
          }
        } catch (err) {
          if (!firstError) {
            firstError = err instanceof Error ? err.message : String(err);
          }
        }
      })
    );

    this.missingTables = missing;
    this.lastError = firstError;
    this.tablesReady = missing.length === 0 && !firstError;

    if (!wasReady && this.tablesReady) {
      await this.seedLocalCommunityTemplatesIfEmpty();
    }

    return this.buildHealthSnapshot();
  }

  private async shouldUseSupabase(): Promise<boolean> {
    if (!this.client) return false;
    if (this.tablesReady) return true;
    if (Date.now() - this.lastProbeAt > REPROBE_INTERVAL_MS) {
      const status = await this.probeSupabase(true);
      return status.mode === 'supabase';
    }
    return false;
  }

  private handleSupabaseFailure(context: string, error: { code?: string; message?: string } | unknown): void {
    const errObj = error && typeof error === 'object' ? (error as { code?: string; message?: string }) : null;
    if (isMissingTableError(errObj)) {
      this.tablesReady = false;
      this.lastError = errObj?.message || 'Required Supabase table not found.';
    } else {
      this.lastError = errObj?.message || (error instanceof Error ? error.message : String(error));
    }
    console.warn(`[Storage] Supabase ${context} failed (${this.lastError}); falling back to local .data/.`);
  }

  private async seedLocalCommunityTemplatesIfEmpty(): Promise<void> {
    if (!this.client || !this.tablesReady) return;
    try {
      const localList = this.loadLocalCommunityTemplates();
      if (localList.length === 0) return;

      const { count, error } = await this.client
        .from('sweeto_community_templates')
        .select('id', { count: 'exact', head: true });
      if (error || (count ?? 0) > 0) return;

      const rows = localList.map((tpl) => this.templateToRow(tpl));
      const { error: insertErr } = await this.client
        .from('sweeto_community_templates')
        .upsert(rows, { onConflict: 'id' });
      if (!insertErr) {
        console.log(`[Storage] Migrated ${rows.length} local community template(s) into Supabase.`);
      }
    } catch {
      // Non-fatal seed attempt
    }
  }

  // =========================================================================
  // Local .data/ JSON helpers (fallback)
  // =========================================================================

  private loadLocalAuthStore(): AuthStoreData {
    try {
      if (!fs.existsSync(this.usersFile)) {
        return { users: [], sessions: [] };
      }
      const raw = fs.readFileSync(this.usersFile, 'utf8');
      const parsed = JSON.parse(raw);
      const now = Date.now();
      const users = Array.isArray(parsed?.users) ? (parsed.users as StoredUser[]) : [];
      const sessions = Array.isArray(parsed?.sessions)
        ? (parsed.sessions as StoredSession[]).filter((s) => {
            if (!s || typeof s.tokenHash !== 'string') return false;
            if (s.revokedReason === 'another_device') {
              const revokedMs = s.revokedAt ? Date.parse(s.revokedAt) : 0;
              return revokedMs > 0 && now - revokedMs < REVOKED_TOMBSTONE_TTL_MS;
            }
            return Date.parse(s.expiresAt) > now;
          })
        : [];
      return { users, sessions };
    } catch {
      return { users: [], sessions: [] };
    }
  }

  private saveLocalAuthStore(data: AuthStoreData): void {
    fs.mkdirSync(path.dirname(this.usersFile), { recursive: true });
    const tempFile = `${this.usersFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, this.usersFile);
  }

  private resolveLocalWorkspaceFile(userId: string): string | null {
    if (!ACCOUNT_ID_PATTERN.test(userId)) return null;
    const resolved = path.resolve(this.workspacesDir, `${userId}.json`);
    if (!resolved.startsWith(this.workspacesDir + path.sep)) return null;
    return resolved;
  }

  private loadLocalWorkspaceSnapshot(userId: string): WorkspaceSnapshot | null {
    const filePath = this.resolveLocalWorkspaceFile(userId);
    if (!filePath || !fs.existsSync(filePath)) return null;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed as WorkspaceSnapshot;
    } catch {
      return null;
    }
  }

  private saveLocalWorkspaceSnapshot(userId: string, snapshot: WorkspaceSnapshot): boolean {
    const filePath = this.resolveLocalWorkspaceFile(userId);
    if (!filePath) return false;
    fs.mkdirSync(this.workspacesDir, { recursive: true });
    const tempFile = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tempFile, filePath);
    return true;
  }

  private loadLocalCommunityTemplates(): StoredCommunityTemplate[] {
    try {
      if (!fs.existsSync(this.communityFile)) return [];
      const raw = fs.readFileSync(this.communityFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (t): t is StoredCommunityTemplate =>
            Boolean(t) &&
            typeof t.id === 'string' &&
            t.id.startsWith('extracted_') &&
            typeof t.ownerTokenHash === 'string'
        );
      }
    } catch {
      // Fallback to empty
    }
    return [];
  }

  private saveLocalCommunityTemplates(list: StoredCommunityTemplate[]): void {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const tmpFile = `${this.communityFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(list, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.communityFile);
  }

  // =========================================================================
  // Row mappers
  // =========================================================================

  private rowToUser(row: Record<string, unknown>): StoredUser {
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      createdAt: String(row.created_at),
    };
  }

  private rowToSession(row: Record<string, unknown>): StoredSession {
    return {
      tokenHash: String(row.token_hash),
      userId: String(row.user_id),
      createdAt: String(row.created_at),
      expiresAt: String(row.expires_at),
      ...(row.revoked_reason === 'another_device' ? { revokedReason: 'another_device' as const } : {}),
      ...(row.revoked_at ? { revokedAt: String(row.revoked_at) } : {}),
    };
  }

  private templateToRow(tpl: StoredCommunityTemplate) {
    const { ownerTokenHash, ...payload } = tpl;
    return {
      id: tpl.id,
      kind: tpl.kind,
      created_at: tpl.createdAt,
      created_by_id: tpl.createdById,
      owner_token_hash: ownerTokenHash,
      payload,
    };
  }

  private rowToTemplate(row: Record<string, unknown>): StoredCommunityTemplate | null {
    const payload = row.payload;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    const p = payload as Record<string, unknown>;
    const id = String(row.id || p.id || '');
    if (!id.startsWith('extracted_')) return null;
    return {
      ...(p as Omit<StoredCommunityTemplate, 'ownerTokenHash'>),
      id: id as `extracted_${string}`,
      kind: row.kind === 'letter' ? 'letter' : 'cv',
      createdAt: String(row.created_at || p.createdAt || new Date().toISOString()),
      createdById: String(row.created_by_id || p.createdById || ''),
      isCommunity: true,
      ownerTokenHash: String(row.owner_token_hash || ''),
    };
  }

  // =========================================================================
  // Auth: Users & Sessions
  // =========================================================================

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    if (await this.shouldUseSupabase()) {
      try {
        const { data, error } = await this.client!
          .from('sweeto_users')
          .select('id, email, display_name, password_hash, created_at')
          .eq('email', email)
          .maybeSingle();
        if (error) {
          this.handleSupabaseFailure('findUserByEmail', error);
        } else {
          return data ? this.rowToUser(data) : null;
        }
      } catch (err) {
        this.handleSupabaseFailure('findUserByEmail', err);
      }
    }

    const store = this.loadLocalAuthStore();
    return store.users.find((u) => u.email === email) ?? null;
  }

  async userIdExists(id: string): Promise<boolean> {
    if (await this.shouldUseSupabase()) {
      try {
        const { data, error } = await this.client!
          .from('sweeto_users')
          .select('id')
          .eq('id', id)
          .maybeSingle();
        if (error) {
          this.handleSupabaseFailure('userIdExists', error);
        } else {
          return Boolean(data);
        }
      } catch (err) {
        this.handleSupabaseFailure('userIdExists', err);
      }
    }

    const store = this.loadLocalAuthStore();
    return store.users.some((u) => u.id === id);
  }

  async createUserWithSession(user: StoredUser, session: StoredSession): Promise<void> {
    if (await this.shouldUseSupabase()) {
      try {
        const { error: userErr } = await this.client!.from('sweeto_users').insert({
          id: user.id,
          email: user.email,
          display_name: user.displayName,
          password_hash: user.passwordHash,
          created_at: user.createdAt,
        });
        if (userErr) {
          if (userErr.code === '23505') {
            throw new DuplicateEmailError();
          }
          this.handleSupabaseFailure('createUserWithSession(user)', userErr);
        } else {
          const { error: sessErr } = await this.client!.from('sweeto_sessions').insert({
            token_hash: session.tokenHash,
            user_id: session.userId,
            created_at: session.createdAt,
            expires_at: session.expiresAt,
            revoked_reason: session.revokedReason ?? null,
            revoked_at: session.revokedAt ?? null,
          });
          if (!sessErr) {
            return;
          }
          this.handleSupabaseFailure('createUserWithSession(session)', sessErr);
        }
      } catch (err) {
        if (err instanceof DuplicateEmailError) throw err;
        this.handleSupabaseFailure('createUserWithSession', err);
      }
    }

    const store = this.loadLocalAuthStore();
    if (store.users.some((u) => u.email === user.email)) {
      throw new DuplicateEmailError();
    }
    store.users.push(user);
    store.sessions.push(session);
    this.saveLocalAuthStore(store);
  }

  async getSessionAndUserByTokenHash(
    tokenHash: string
  ): Promise<
    | { status: 'valid'; user: StoredUser; tokenHash: string }
    | { status: 'replaced' }
    | { status: 'invalid' }
  > {
    if (await this.shouldUseSupabase()) {
      try {
        const { data: sessionRow, error: sessErr } = await this.client!
          .from('sweeto_sessions')
          .select('token_hash, user_id, created_at, expires_at, revoked_reason, revoked_at')
          .eq('token_hash', tokenHash)
          .maybeSingle();
        if (sessErr) {
          this.handleSupabaseFailure('getSessionAndUserByTokenHash(session)', sessErr);
        } else {
          if (!sessionRow) return { status: 'invalid' };
          const session = this.rowToSession(sessionRow);
          if (session.revokedReason === 'another_device') {
            const revokedMs = session.revokedAt ? Date.parse(session.revokedAt) : 0;
            if (revokedMs > 0 && Date.now() - revokedMs < REVOKED_TOMBSTONE_TTL_MS) {
              return { status: 'replaced' };
            }
            return { status: 'invalid' };
          }
          if (Date.parse(session.expiresAt) <= Date.now()) {
            return { status: 'invalid' };
          }
          const { data: userRow, error: userErr } = await this.client!
            .from('sweeto_users')
            .select('id, email, display_name, password_hash, created_at')
            .eq('id', session.userId)
            .maybeSingle();
          if (userErr) {
            this.handleSupabaseFailure('getSessionAndUserByTokenHash(user)', userErr);
          } else {
            if (!userRow) return { status: 'invalid' };
            return { status: 'valid', user: this.rowToUser(userRow), tokenHash };
          }
        }
      } catch (err) {
        this.handleSupabaseFailure('getSessionAndUserByTokenHash', err);
      }
    }

    const store = this.loadLocalAuthStore();
    const session = store.sessions.find((s) => s.tokenHash === tokenHash);
    if (!session) return { status: 'invalid' };
    if (session.revokedReason === 'another_device') {
      return { status: 'replaced' };
    }
    if (Date.parse(session.expiresAt) <= Date.now()) return { status: 'invalid' };
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) return { status: 'invalid' };
    return { status: 'valid', user, tokenHash };
  }

  async createLoginSessionWithDeviceLimit(params: {
    userId: string;
    newSession: StoredSession;
    maxDevices: number | null;
    nowIso: string;
  }): Promise<{ replacedOtherDevice: boolean; activeDeviceCount: number }> {
    const { userId, newSession, maxDevices, nowIso } = params;

    if (await this.shouldUseSupabase()) {
      try {
        const { data: existingRows, error: listErr } = await this.client!
          .from('sweeto_sessions')
          .select('token_hash, user_id, created_at, expires_at, revoked_reason, revoked_at')
          .eq('user_id', userId)
          .is('revoked_reason', null)
          .gt('expires_at', nowIso)
          .order('created_at', { ascending: true });

        if (listErr) {
          this.handleSupabaseFailure('createLoginSessionWithDeviceLimit(list)', listErr);
        } else {
          const activeForUser = (existingRows ?? []).map((r) => this.rowToSession(r));
          let replacedOtherDevice = false;

          if (maxDevices !== null) {
            const evictCount = activeForUser.length - (maxDevices - 1);
            if (evictCount > 0) {
              const toEvictHashes = activeForUser.slice(0, evictCount).map((s) => s.tokenHash);
              const { error: evictErr } = await this.client!
                .from('sweeto_sessions')
                .update({
                  revoked_reason: 'another_device',
                  revoked_at: nowIso,
                })
                .in('token_hash', toEvictHashes);
              if (evictErr) {
                this.handleSupabaseFailure('createLoginSessionWithDeviceLimit(evict)', evictErr);
              } else {
                replacedOtherDevice = true;
              }
            }
          }

          const { error: insertErr } = await this.client!.from('sweeto_sessions').insert({
            token_hash: newSession.tokenHash,
            user_id: newSession.userId,
            created_at: newSession.createdAt,
            expires_at: newSession.expiresAt,
            revoked_reason: null,
            revoked_at: null,
          });

          if (!insertErr) {
            // Opportunistically clean up expired sessions & old tombstones for this user
            const tombstoneCutoff = new Date(Date.now() - REVOKED_TOMBSTONE_TTL_MS).toISOString();
            void this.client!
              .from('sweeto_sessions')
              .delete()
              .eq('user_id', userId)
              .lt('expires_at', nowIso);
            void this.client!
              .from('sweeto_sessions')
              .delete()
              .eq('user_id', userId)
              .eq('revoked_reason', 'another_device')
              .lt('revoked_at', tombstoneCutoff);

            const activeDeviceCount =
              maxDevices === null
                ? activeForUser.length + 1
                : Math.min(maxDevices, activeForUser.length + 1);
            return { replacedOtherDevice, activeDeviceCount };
          }
          this.handleSupabaseFailure('createLoginSessionWithDeviceLimit(insert)', insertErr);
        }
      } catch (err) {
        this.handleSupabaseFailure('createLoginSessionWithDeviceLimit', err);
      }
    }

    const store = this.loadLocalAuthStore();
    let replacedOtherDevice = false;
    const activeForUser = store.sessions
      .filter((s) => s.userId === userId && !s.revokedReason)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

    if (maxDevices !== null) {
      const evictCount = activeForUser.length - (maxDevices - 1);
      if (evictCount > 0) {
        const toEvict = new Set(activeForUser.slice(0, evictCount).map((s) => s.tokenHash));
        store.sessions = store.sessions.map((s) => {
          if (toEvict.has(s.tokenHash)) {
            replacedOtherDevice = true;
            return {
              ...s,
              revokedReason: 'another_device' as const,
              revokedAt: nowIso,
            };
          }
          return s;
        });
      }
    }

    store.sessions.push(newSession);
    this.saveLocalAuthStore(store);

    const activeDeviceCount =
      maxDevices === null
        ? activeForUser.length + 1
        : Math.min(maxDevices, activeForUser.length + 1);
    return { replacedOtherDevice, activeDeviceCount };
  }

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    if (await this.shouldUseSupabase()) {
      try {
        const { error } = await this.client!
          .from('sweeto_sessions')
          .delete()
          .eq('token_hash', tokenHash);
        if (!error) return;
        this.handleSupabaseFailure('deleteSessionByTokenHash', error);
      } catch (err) {
        this.handleSupabaseFailure('deleteSessionByTokenHash', err);
      }
    }

    const store = this.loadLocalAuthStore();
    const filtered = store.sessions.filter((s) => s.tokenHash !== tokenHash);
    if (filtered.length !== store.sessions.length) {
      store.sessions = filtered;
      this.saveLocalAuthStore(store);
    }
  }

  // =========================================================================
  // Workspaces
  // =========================================================================

  async loadUserWorkspaceSnapshot(userId: string): Promise<WorkspaceSnapshot | null> {
    if (!ACCOUNT_ID_PATTERN.test(userId)) return null;

    if (await this.shouldUseSupabase()) {
      try {
        const { data, error } = await this.client!
          .from('sweeto_workspaces')
          .select('snapshot')
          .eq('user_id', userId)
          .maybeSingle();
        if (error) {
          this.handleSupabaseFailure('loadUserWorkspaceSnapshot', error);
        } else {
          if (!data || !data.snapshot || typeof data.snapshot !== 'object') {
            return null;
          }
          return data.snapshot as WorkspaceSnapshot;
        }
      } catch (err) {
        this.handleSupabaseFailure('loadUserWorkspaceSnapshot', err);
      }
    }

    return this.loadLocalWorkspaceSnapshot(userId);
  }

  async saveUserWorkspaceSnapshot(userId: string, snapshot: WorkspaceSnapshot): Promise<boolean> {
    if (!ACCOUNT_ID_PATTERN.test(userId)) return false;

    if (await this.shouldUseSupabase()) {
      try {
        const { error } = await this.client!.from('sweeto_workspaces').upsert(
          {
            user_id: userId,
            updated_at: snapshot.updatedAt || new Date().toISOString(),
            snapshot,
          },
          { onConflict: 'user_id' }
        );
        if (!error) return true;
        this.handleSupabaseFailure('saveUserWorkspaceSnapshot', error);
      } catch (err) {
        this.handleSupabaseFailure('saveUserWorkspaceSnapshot', err);
      }
    }

    return this.saveLocalWorkspaceSnapshot(userId, snapshot);
  }

  // =========================================================================
  // Community Templates
  // =========================================================================

  async listCommunityTemplates(): Promise<StoredCommunityTemplate[]> {
    if (await this.shouldUseSupabase()) {
      try {
        const { data, error } = await this.client!
          .from('sweeto_community_templates')
          .select('id, kind, created_at, created_by_id, owner_token_hash, payload')
          .order('created_at', { ascending: false })
          .limit(MAX_COMMUNITY_TEMPLATES);
        if (error) {
          this.handleSupabaseFailure('listCommunityTemplates', error);
        } else {
          return (data ?? [])
            .map((row) => this.rowToTemplate(row as Record<string, unknown>))
            .filter((t): t is StoredCommunityTemplate => Boolean(t));
        }
      } catch (err) {
        this.handleSupabaseFailure('listCommunityTemplates', err);
      }
    }

    return this.loadLocalCommunityTemplates();
  }

  async insertCommunityTemplate(record: StoredCommunityTemplate): Promise<void> {
    if (await this.shouldUseSupabase()) {
      try {
        const { error } = await this.client!
          .from('sweeto_community_templates')
          .insert(this.templateToRow(record));
        if (!error) {
          return;
        }
        this.handleSupabaseFailure('insertCommunityTemplate', error);
      } catch (err) {
        this.handleSupabaseFailure('insertCommunityTemplate', err);
      }
    }

    const current = this.loadLocalCommunityTemplates();
    const next = [record, ...current].slice(0, MAX_COMMUNITY_TEMPLATES);
    this.saveLocalCommunityTemplates(next);
  }

  async getCommunityTemplateById(id: string): Promise<StoredCommunityTemplate | null> {
    if (await this.shouldUseSupabase()) {
      try {
        const { data, error } = await this.client!
          .from('sweeto_community_templates')
          .select('id, kind, created_at, created_by_id, owner_token_hash, payload')
          .eq('id', id)
          .maybeSingle();
        if (error) {
          this.handleSupabaseFailure('getCommunityTemplateById', error);
        } else {
          return data ? this.rowToTemplate(data as Record<string, unknown>) : null;
        }
      } catch (err) {
        this.handleSupabaseFailure('getCommunityTemplateById', err);
      }
    }

    const current = this.loadLocalCommunityTemplates();
    return current.find((t) => t.id === id) ?? null;
  }

  async deleteCommunityTemplateById(id: string): Promise<void> {
    if (await this.shouldUseSupabase()) {
      try {
        const { error } = await this.client!
          .from('sweeto_community_templates')
          .delete()
          .eq('id', id);
        if (!error) return;
        this.handleSupabaseFailure('deleteCommunityTemplateById', error);
      } catch (err) {
        this.handleSupabaseFailure('deleteCommunityTemplateById', err);
      }
    }

    const current = this.loadLocalCommunityTemplates();
    const next = current.filter((t) => t.id !== id);
    this.saveLocalCommunityTemplates(next);
  }
}
