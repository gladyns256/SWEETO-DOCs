import { BuiltInTemplateId, CoverLetterTemplateId, ExtractedTemplateConfig } from '../types/cv';

/**
 * Free tier limits:
 * - 2 CV templates & 2 cover letter templates
 * - 2 document uploads total
 * - 0 template extractions
 * - Locked (view-only) My Library
 * - 600 FCFA per-document download/print
 * - 1 active device session at a time
 *
 * Pro tier limits (5,000 FCFA / month):
 * - 20 CV profession templates unlocked (+ blank layouts)
 * - 10 cover letter templates unlocked
 * - Full My Library access (view, edit, duplicate, delete)
 * - 15 document uploads & edits per day (resets the next day)
 * - 10 template extractions per month (resets the next month)
 * - Up to 5 devices logged in at once
 * - Downloads & prints included
 *
 * Yearly tier limits (3,500 FCFA × 12 = 42,000 FCFA / year):
 * - ALL CV & cover letter templates unlocked (every built-in & community template)
 * - Full My Library access (view, edit, duplicate, delete)
 * - Unlimited document uploads & edits
 * - Unlimited template extractions
 * - Unlimited devices logged in at once
 * - Downloads & prints included
 */
export type UserPlanTier = 'free' | 'pro' | 'yearly';

export const FREE_UPLOAD_LIMIT = 2;
export const SINGLE_EXPORT_PRICE_FCFA = 600;
export const PASS_24H_PRICE_FCFA = 1000;

export const PRO_MONTHLY_PRICE_FCFA = 5000;
export const PRO_CV_TEMPLATE_LIMIT = 20;
export const PRO_LETTER_TEMPLATE_LIMIT = 10;
export const PRO_DAILY_UPLOAD_LIMIT = 15;
export const PRO_MONTHLY_EXTRACT_LIMIT = 10;
export const PRO_MAX_DEVICES = 5;

export const YEARLY_MONTHLY_EQUIVALENT_FCFA = 3500;
export const YEARLY_PRICE_FCFA = YEARLY_MONTHLY_EQUIVALENT_FCFA * 12;
export const YEARLY_SAVINGS_FCFA = PRO_MONTHLY_PRICE_FCFA * 12 - YEARLY_PRICE_FCFA;

export function normalizePlanTier(
  planTier: unknown,
  legacyProUnlocked?: boolean
): UserPlanTier {
  if (planTier === 'yearly') return 'yearly';
  if (planTier === 'pro') return 'pro';
  if (planTier === 'free') return 'free';
  return legacyProUnlocked ? 'pro' : 'free';
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const FREE_LAYOUT_TEMPLATE_IDS: readonly BuiltInTemplateId[] = [
  'circulaire',
  'elegant',
] as const;

export const FREE_PROFESSION_TEMPLATE_IDS: readonly string[] = [
  'police_officer',
  'medical_doctor',
] as const;

export const PRO_PROFESSION_TEMPLATE_IDS: readonly string[] = [
  'police_officer',
  'criminal_detective',
  'firefighter_emt',
  'military_veteran',
  'security_supervisor',
  'lawyer_attorney',
  'medical_doctor',
  'surgeon_specialist',
  'registered_nurse',
  'pharmacist',
  'dentist',
  'psychologist',
  'lab_technician',
  'software_engineer',
  'data_scientist',
  'cybersecurity_analyst',
  'civil_engineer',
  'electrical_engineer',
  'mechanical_engineer',
  'architect',
] as const;

export const FREE_COVER_LETTER_TEMPLATE_IDS: readonly CoverLetterTemplateId[] = [
  'cl_sovereign',
  'cl_meridian',
] as const;

export const PRO_COVER_LETTER_TEMPLATE_IDS: readonly CoverLetterTemplateId[] = [
  'cl_sovereign',
  'cl_meridian',
  'cl_diplomat',
  'cl_vanguard',
  'cl_atelier',
  'cl_monolith',
  'cl_oxford',
  'cl_cobalt_frame',
  'cl_aurora',
  'cl_swiss_grid',
] as const;

export function isLayoutTemplateFree(id: BuiltInTemplateId): boolean {
  return FREE_LAYOUT_TEMPLATE_IDS.includes(id);
}

export function isProfessionTemplateFree(id: string): boolean {
  return FREE_PROFESSION_TEMPLATE_IDS.includes(id);
}

export function isProfessionTemplateInPro(id: string): boolean {
  return PRO_PROFESSION_TEMPLATE_IDS.includes(id);
}

export function isCoverLetterTemplateFree(id: CoverLetterTemplateId): boolean {
  return FREE_COVER_LETTER_TEMPLATE_IDS.includes(id);
}

export function isCoverLetterTemplateInPro(id: CoverLetterTemplateId): boolean {
  return PRO_COVER_LETTER_TEMPLATE_IDS.includes(id);
}

function coerceTier(access: UserPlanTier | boolean): UserPlanTier {
  if (access === 'yearly' || access === 'pro' || access === 'free') return access;
  return access ? 'pro' : 'free';
}

export function isLayoutTemplateLocked(
  id: BuiltInTemplateId,
  access: UserPlanTier | boolean
): boolean {
  const tier = coerceTier(access);
  if (tier === 'yearly' || tier === 'pro') return false;
  return !isLayoutTemplateFree(id);
}

export function isProfessionTemplateLocked(
  id: string,
  access: UserPlanTier | boolean
): boolean {
  const tier = coerceTier(access);
  if (tier === 'yearly') return false;
  if (tier === 'pro') return !isProfessionTemplateInPro(id);
  return !isProfessionTemplateFree(id);
}

export function isCoverLetterTemplateLocked(
  id: CoverLetterTemplateId,
  access: UserPlanTier | boolean
): boolean {
  const tier = coerceTier(access);
  if (tier === 'yearly') return false;
  if (tier === 'pro') return !isCoverLetterTemplateInPro(id);
  return !isCoverLetterTemplateFree(id);
}

/**
 * Extracted templates are free to the uploader/owner and locked to everyone else
 * unless Pro or Yearly access is unlocked.
 */
export function isExtractedTemplateFreeForUser(
  tpl: Pick<ExtractedTemplateConfig, 'id' | 'createdById' | 'isCommunity'>,
  currentUserId?: string,
  ownedTemplateIds?: Set<string>
): boolean {
  if (!tpl.isCommunity) return true;
  if (ownedTemplateIds && ownedTemplateIds.has(tpl.id)) return true;
  if (currentUserId && tpl.createdById && tpl.createdById === currentUserId) return true;
  return false;
}

export function isExtractedTemplateLocked(
  tpl: Pick<ExtractedTemplateConfig, 'id' | 'createdById' | 'isCommunity'>,
  access: UserPlanTier | boolean,
  currentUserId?: string,
  ownedTemplateIds?: Set<string>
): boolean {
  const tier = coerceTier(access);
  if (tier === 'yearly' || tier === 'pro') return false;
  return !isExtractedTemplateFreeForUser(tpl, currentUserId, ownedTemplateIds);
}
