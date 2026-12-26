export interface UserWorkspaceAccount {
  id: string;
  displayName: string;
  createdAt: string;
  email?: string;
  isAuthenticated?: boolean;
}

const ACCOUNTS_REGISTRY_KEY = 'vellum_user_accounts_v1';
const ACTIVE_ACCOUNT_KEY = 'vellum_active_user_id_v1';
const SIGNED_IN_MARKER_KEY = 'vellum_was_signed_in_v1';

// Legacy pre-multi-user keys so the initial user keeps their existing saved work
const LEGACY_KEYS = {
  docs: 'vellum_cv_documents_v2',
  activeDocId: 'vellum_cv_active_id_v2',
  letters: 'vellum_cover_letters_v1',
  activeLetterId: 'vellum_active_letter_id_v1',
  templates: 'vellum_extracted_templates_v1',
  defaults: 'vellum_profile_defaults_v1',
  locale: 'vellum_ui_locale_v1',
  proUnlocked: 'vellum_pro_unlocked_v1',
};

export function generateUserAccountId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `VL-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

export function isValidAccountId(id: string): boolean {
  return /^VL-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(id);
}

export function getUserStorageKeys(userId: string) {
  const safeId = userId.replace(/[^A-Za-z0-9_-]/g, '');
  const prefix = `vellum_u_${safeId}_`;
  return {
    docs: `${prefix}cv_documents`,
    activeDocId: `${prefix}active_cv_id`,
    letters: `${prefix}cover_letters`,
    activeLetterId: `${prefix}active_letter_id`,
    defaults: `${prefix}profile_defaults`,
    locale: `${prefix}ui_locale`,
    proUnlocked: `${prefix}pro_unlocked`,
    planTier: `${prefix}plan_tier`,
    templatesCache: `${prefix}local_extracted_templates`,
    ownerTokens: `${prefix}template_owner_tokens`,
    uploadCount: `${prefix}upload_count`,
    dailyUploads: `${prefix}daily_uploads`,
    monthlyExtracts: `${prefix}monthly_extracts`,
    paidExports: `${prefix}paid_exports`,
  };
}

export interface DailyQuotaRecord {
  date: string;
  count: number;
}

export interface MonthlyQuotaRecord {
  month: string;
  count: number;
}

export function loadUserAccounts(): UserWorkspaceAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = parsed.filter(
          (item): item is UserWorkspaceAccount =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            item.id.length > 0 &&
            typeof item.displayName === 'string'
        );
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const initial: UserWorkspaceAccount = {
    id: generateUserAccountId(),
    displayName: 'Personal Workspace',
    createdAt: new Date().toISOString(),
  };

  // Never resurrect legacy personal data into a brand-new guest workspace
  try {
    Object.values(LEGACY_KEYS).forEach((k) => {
      if (k !== LEGACY_KEYS.locale) localStorage.removeItem(k);
    });
    localStorage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify([initial]));
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, initial.id);
  } catch {
    // Ignore storage write errors
  }

  return [initial];
}

export function saveUserAccounts(accounts: UserWorkspaceAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage errors
  }
}

export function getActiveUserId(accounts: UserWorkspaceAccount[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (saved && accounts.some((a) => a.id === saved)) return saved;
  } catch {
    // Ignore
  }
  const fallback = accounts[0]?.id || generateUserAccountId();
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, fallback);
  } catch {
    // Ignore
  }
  return fallback;
}

export function setActiveUserId(userId: string): void {
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, userId);
  } catch {
    // Ignore
  }
}

export function upsertAuthenticatedAccount(user: {
  id: string;
  displayName: string;
  email: string;
  createdAt: string;
}): UserWorkspaceAccount[] {
  const existing = loadUserAccounts();
  const nextEntry: UserWorkspaceAccount = {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    createdAt: user.createdAt,
    isAuthenticated: true,
  };
  const foundIdx = existing.findIndex((a) => a.id === user.id);
  const nextAccounts =
    foundIdx >= 0
      ? existing.map((a, idx) => (idx === foundIdx ? { ...a, ...nextEntry } : a))
      : [nextEntry, ...existing];
  saveUserAccounts(nextAccounts);
  setActiveUserId(user.id);
  return nextAccounts;
}

export function purgeUserWorkspaceData(userId: string): void {
  const keys = getUserStorageKeys(userId);
  try {
    Object.values(keys).forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function markDeviceSignedIn(signedIn: boolean): void {
  try {
    if (signedIn) {
      localStorage.setItem(SIGNED_IN_MARKER_KEY, 'true');
    } else {
      localStorage.removeItem(SIGNED_IN_MARKER_KEY);
    }
  } catch {
    // Ignore
  }
}

export function wasDeviceSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_MARKER_KEY) === 'true';
  } catch {
    return false;
  }
}

export function purgeAllWorkspaceStorage(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith('vellum_u_') ||
        k === ACCOUNTS_REGISTRY_KEY ||
        k === ACTIVE_ACCOUNT_KEY ||
        k === SIGNED_IN_MARKER_KEY ||
        (k !== LEGACY_KEYS.locale &&
          (Object.values(LEGACY_KEYS) as string[]).includes(k))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function loadOwnerTokens(userId: string): Record<string, string> {
  const keys = getUserStorageKeys(userId);
  try {
    const raw = localStorage.getItem(keys.ownerTokens);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Ignore
  }
  return {};
}

export function saveOwnerToken(userId: string, templateId: string, token: string): void {
  const keys = getUserStorageKeys(userId);
  const current = loadOwnerTokens(userId);
  current[templateId] = token;
  try {
    localStorage.setItem(keys.ownerTokens, JSON.stringify(current));
  } catch {
    // Ignore
  }
}

export function removeOwnerToken(userId: string, templateId: string): void {
  const keys = getUserStorageKeys(userId);
  const current = loadOwnerTokens(userId);
  delete current[templateId];
  try {
    localStorage.setItem(keys.ownerTokens, JSON.stringify(current));
  } catch {
    // Ignore
  }
}

export function loadUserUploadCount(userId: string): number {
  const keys = getUserStorageKeys(userId);
  try {
    const raw = localStorage.getItem(keys.uploadCount);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveUserUploadCount(userId: string, count: number): void {
  const keys = getUserStorageKeys(userId);
  try {
    localStorage.setItem(keys.uploadCount, String(Math.max(0, count)));
  } catch {
    // Ignore
  }
}

export function loadUserPaidExports(userId: string): string[] {
  const keys = getUserStorageKeys(userId);
  try {
    const raw = localStorage.getItem(keys.paidExports);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveUserPaidExports(userId: string, ids: string[]): void {
  const keys = getUserStorageKeys(userId);
  try {
    localStorage.setItem(keys.paidExports, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore
  }
}

export function loadUserPlanTier(userId: string): 'free' | 'pro' | 'yearly' {
  const keys = getUserStorageKeys(userId);
  try {
    const saved = localStorage.getItem(keys.planTier);
    if (saved === 'yearly' || saved === 'pro' || saved === 'free') return saved;
    if (localStorage.getItem(keys.proUnlocked) === 'true') return 'pro';
  } catch {
    // Ignore
  }
  return 'free';
}

export function saveUserPlanTier(
  userId: string,
  tier: 'free' | 'pro' | 'yearly'
): void {
  const keys = getUserStorageKeys(userId);
  try {
    localStorage.setItem(keys.planTier, tier);
    localStorage.setItem(keys.proUnlocked, String(tier !== 'free'));
  } catch {
    // Ignore
  }
}

export function loadUserDailyUploads(userId: string, todayKey: string): DailyQuotaRecord {
  const keys = getUserStorageKeys(userId);
  try {
    const raw = localStorage.getItem(keys.dailyUploads);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === todayKey && Number.isFinite(Number(parsed.count))) {
        return { date: todayKey, count: Math.max(0, Math.floor(Number(parsed.count))) };
      }
    }
  } catch {
    // Ignore
  }
  return { date: todayKey, count: 0 };
}

export function saveUserDailyUploads(userId: string, record: DailyQuotaRecord): void {
  const keys = getUserStorageKeys(userId);
  try {
    localStorage.setItem(keys.dailyUploads, JSON.stringify(record));
  } catch {
    // Ignore
  }
}

export function loadUserMonthlyExtracts(userId: string, monthKey: string): MonthlyQuotaRecord {
  const keys = getUserStorageKeys(userId);
  try {
    const raw = localStorage.getItem(keys.monthlyExtracts);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.month === monthKey && Number.isFinite(Number(parsed.count))) {
        return { month: monthKey, count: Math.max(0, Math.floor(Number(parsed.count))) };
      }
    }
  } catch {
    // Ignore
  }
  return { month: monthKey, count: 0 };
}

export function saveUserMonthlyExtracts(userId: string, record: MonthlyQuotaRecord): void {
  const keys = getUserStorageKeys(userId);
  try {
    localStorage.setItem(keys.monthlyExtracts, JSON.stringify(record));
  } catch {
    // Ignore
  }
}
