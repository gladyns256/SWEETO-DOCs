import { CoverLetterDocument, CVDocument, UILocale } from '../types/cv';
import { readApiJson } from './fileUpload';

export type AIRewriteAction = 'write' | 'improve' | 'grammar' | 'shorter' | 'translate';
export type AIFieldType = 'summary' | 'experience' | 'highlight' | 'letter';

export interface AIReviewIssue {
  id: string;
  section:
    | 'personal'
    | 'summary'
    | 'experience'
    | 'education'
    | 'skills'
    | 'languages'
    | 'letter-body'
    | 'general';
  severity: 'high' | 'medium' | 'tip';
  title: string;
  explanation: string;
  suggestion: string;
}

export interface AIReviewMissingSkill {
  name: string;
  category: 'technical' | 'tool' | 'soft';
  reason: string;
}

export interface AIReviewFormattingIssue {
  id: string;
  section:
    | 'personal'
    | 'summary'
    | 'experience'
    | 'education'
    | 'skills'
    | 'languages'
    | 'letter-body'
    | 'general';
  severity: 'high' | 'medium' | 'tip';
  title: string;
  explanation: string;
  fix: string;
}

export interface AIReviewTailoringSuggestion {
  id: string;
  targetAngle: string;
  title: string;
  action: string;
  keywords: string[];
}

export interface AIReviewResult {
  score: number;
  skillsScore?: number;
  formattingScore?: number;
  tailoringScore?: number;
  headline: string;
  strengths: string[];
  missingSkills?: AIReviewMissingSkill[];
  formattingIssues?: AIReviewFormattingIssue[];
  tailoringSuggestions?: AIReviewTailoringSuggestion[];
  issues: AIReviewIssue[];
  suggestedSummary: string;
}

export interface AITailorCVResult {
  matchScore: number;
  jobTitle: string;
  company: string;
  summary: string;
  missingSkills: string[];
  tips: string[];
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

function compactCvForAi(doc: CVDocument) {
  const allText = [
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, e.description, ...e.highlights]),
    ...doc.education.flatMap((e) => [e.degree, e.institution, e.notes]),
    ...doc.skills.map((s) => s.name),
  ]
    .join(' ')
    .trim();
  const estimatedWordCount = allText ? allText.split(/\s+/).length : 0;

  return {
    title: doc.title,
    personal: {
      firstName: doc.personal.firstName,
      lastName: doc.personal.lastName,
      role: doc.personal.role,
      email: doc.personal.email,
      phone: doc.personal.phone,
      address: doc.personal.address,
      city: doc.personal.city,
      website: doc.personal.website,
      linkedin: doc.personal.linkedin,
    },
    summary: doc.summary,
    experience: doc.experience.map((e) => ({
      role: e.role,
      company: e.company,
      startDate: e.startDate,
      endDate: e.endDate,
      current: e.current,
      description: e.description,
      highlights: e.highlights,
    })),
    education: doc.education.map((e) => ({
      degree: e.degree,
      institution: e.institution,
      startDate: e.startDate,
      endDate: e.endDate,
      current: e.current,
      notes: e.notes,
    })),
    skills: doc.skills.map((s) => ({ name: s.name, level: s.level })),
    languages: doc.languages.map((l) => ({ name: l.name, level: l.level })),
    certifications: doc.certifications.map((c) => c.title),
    interests: doc.interests,
    formatting: {
      templateId: doc.templateId,
      paperSize: doc.design.paperSize,
      fontFamily: doc.design.fontFamily || doc.design.font,
      fontSize: doc.design.fontSize || 'md',
      lineHeight: doc.design.lineHeight || 'normal',
      pageMargin: doc.design.pageMargin || 'md',
      columnLayout: doc.design.columnLayout || 'balanced',
      density: doc.design.density,
      hasPhoto: Boolean(doc.personal.photoUrl),
      hasQrCode: Boolean(doc.personal.qrCodeUrl),
      activeSections: doc.activeSections,
      experienceCount: doc.experience.length,
      experienceWithBulletsCount: doc.experience.filter(
        (e) => e.highlights.filter((h) => h.trim().length > 0).length > 0
      ).length,
      skillCount: doc.skills.length,
      educationCount: doc.education.length,
      languageCount: doc.languages.length,
      estimatedWordCount,
    },
  };
}

function compactLetterForAi(letter: CoverLetterDocument) {
  return {
    title: letter.title,
    senderName: `${letter.personal.firstName} ${letter.personal.lastName}`.trim(),
    senderRole: letter.personal.role,
    recipientCompany: letter.recipient.company,
    recipientContact: letter.recipient.contactName,
    subject: letter.subject,
    greeting: letter.greeting,
    body: letter.body,
    closing: letter.closing,
    signatureName: letter.signatureName,
  };
}

export async function draftDocumentWithAI(params: {
  kind: 'cv' | 'letter';
  notes: string;
  targetRole: string;
  company?: string;
  locale: UILocale;
  sourceCv?: CVDocument;
}): Promise<Record<string, unknown>> {
  const res = await fetch('/api/ai/draft-document', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: params.kind,
      notes: params.notes,
      targetRole: params.targetRole,
      company: params.company || '',
      locale: params.locale,
      sourceCv: params.sourceCv ? compactCvForAi(params.sourceCv) : undefined,
    }),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible de générer le document pour le moment.'
      : 'Could not generate the document right now.'
  );
  if (!res.ok) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible de générer le document pour le moment.'
            : 'Could not generate the document right now.')
      )
    );
  }
  return (payload.data as Record<string, unknown>) || {};
}

export async function rewriteTextWithAI(params: {
  action: AIRewriteAction;
  fieldType: AIFieldType;
  text: string;
  context?: string;
  locale: UILocale;
}): Promise<string> {
  const res = await fetch('/api/ai/rewrite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible d’améliorer le texte pour le moment.'
      : 'Could not update the text right now.'
  );
  if (!res.ok) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible d’améliorer le texte pour le moment.'
            : 'Could not update the text right now.')
      )
    );
  }
  return String(payload.text || '').trim();
}

export async function reviewDocumentWithAI(params: {
  kind: 'cv' | 'letter';
  cvDoc?: CVDocument;
  letterDoc?: CoverLetterDocument;
  locale: UILocale;
}): Promise<AIReviewResult> {
  const compact =
    params.kind === 'letter' && params.letterDoc
      ? compactLetterForAi(params.letterDoc)
      : params.cvDoc
      ? compactCvForAi(params.cvDoc)
      : null;

  const res = await fetch('/api/ai/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: params.kind,
      document: compact,
      locale: params.locale,
    }),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible d’analyser ce document pour le moment.'
      : 'Could not review this document right now.'
  );
  if (!res.ok || !payload.review) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible d’analyser ce document pour le moment.'
            : 'Could not review this document right now.')
      )
    );
  }
  return payload.review as AIReviewResult;
}

export async function tailorDocumentWithAI(params: {
  mode: 'cv' | 'letter';
  cvDoc?: CVDocument;
  jobDescription: string;
  locale: UILocale;
}): Promise<
  | { mode: 'cv'; tailored: AITailorCVResult }
  | { mode: 'letter'; letter: Record<string, unknown> }
> {
  const res = await fetch('/api/ai/tailor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: params.mode,
      document: params.cvDoc ? compactCvForAi(params.cvDoc) : undefined,
      jobDescription: params.jobDescription,
      locale: params.locale,
    }),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible d’adapter le document pour le moment.'
      : 'Could not tailor the document right now.'
  );
  if (!res.ok) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible d’adapter le document pour le moment.'
            : 'Could not tailor the document right now.')
      )
    );
  }
  if (params.mode === 'letter') {
    return {
      mode: 'letter',
      letter: (payload.letter as Record<string, unknown>) || {},
    };
  }
  return {
    mode: 'cv',
    tailored: payload.tailored as AITailorCVResult,
  };
}

export async function askAssistantWithAI(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  locale: UILocale;
  view: string;
  cvDoc?: CVDocument;
  letterDoc?: CoverLetterDocument;
}): Promise<string> {
  const context: Record<string, unknown> = { view: params.view };
  if (params.view === 'letter-editor' || params.view === 'letter-preview') {
    if (params.letterDoc) context.activeLetter = compactLetterForAi(params.letterDoc);
  } else if (params.cvDoc) {
    context.activeCv = compactCvForAi(params.cvDoc);
  }

  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      context,
      locale: params.locale,
    }),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Le guide est momentanément indisponible.'
      : 'The helper is temporarily unavailable.'
  );
  if (!res.ok) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Le guide est momentanément indisponible.'
            : 'The helper is temporarily unavailable.')
      )
    );
  }
  return String(payload.reply || '').trim();
}

export interface AISectionGuideResult {
  explanation: string;
  tips: string[];
  suggestions: string[];
}

export async function getSectionGuideWithAI(params: {
  sectionKey: string;
  sectionLabel: string;
  role?: string;
  context?: string;
  locale: UILocale;
}): Promise<AISectionGuideResult> {
  const res = await fetch('/api/ai/section-guide', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible de charger des suggestions pour le moment.'
      : 'Could not load suggestions right now.'
  );
  if (!res.ok || !payload.guide) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible de charger des suggestions pour le moment.'
            : 'Could not load suggestions right now.')
      )
    );
  }
  return payload.guide as AISectionGuideResult;
}

export interface AIResignationLetterResult {
  subject: string;
  greeting: string;
  body: string;
  closing: string;
}

export async function generateResignationLetterWithAI(params: {
  fullName: string;
  jobTitle: string;
  company: string;
  managerName: string;
  lastDay: string;
  noticePeriod: string;
  tone: 'formal' | 'grateful' | 'direct';
  reason: string;
  handover: string;
  locale: UILocale;
}): Promise<AIResignationLetterResult> {
  const res = await fetch('/api/ai/resignation-letter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible de rédiger la lettre de démission pour le moment.'
      : 'Could not draft the resignation letter right now.'
  );
  if (!res.ok || !payload.letter) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible de rédiger la lettre de démission pour le moment.'
            : 'Could not draft the resignation letter right now.')
      )
    );
  }
  return payload.letter as AIResignationLetterResult;
}

export interface AISkillsGeneratorResult {
  hardSkills: string[];
  softSkills: string[];
  tools: string[];
}

export async function generateCVSkillsWithAI(params: {
  role: string;
  industry?: string;
  level: 'entry' | 'mid' | 'senior';
  locale: UILocale;
}): Promise<AISkillsGeneratorResult> {
  const res = await fetch('/api/ai/generate-skills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible de générer des compétences pour le moment.'
      : 'Could not generate skills right now.'
  );
  if (!res.ok || !payload.skills) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible de générer des compétences pour le moment.'
            : 'Could not generate skills right now.')
      )
    );
  }
  return payload.skills as AISkillsGeneratorResult;
}

export interface AISummaryOption {
  label: string;
  text: string;
}

export async function generateCVSummaryWithAI(params: {
  role: string;
  years?: string;
  strengths: string;
  tone: 'confident' | 'concise' | 'career-change' | 'student';
  locale: UILocale;
}): Promise<AISummaryOption[]> {
  const res = await fetch('/api/ai/generate-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible de générer un résumé pour le moment.'
      : 'Could not generate CV summaries right now.'
  );
  if (!res.ok || !payload.result) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible de générer un résumé pour le moment.'
            : 'Could not generate CV summaries right now.')
      )
    );
  }
  const result = payload.result as { options?: AISummaryOption[] };
  return Array.isArray(result.options) ? result.options : [];
}

export interface AIHeadshotCheckItem {
  label: string;
  pass: boolean;
  note: string;
}

export interface AIHeadshotReviewResult {
  score: number;
  verdict: string;
  tips: string[];
  checks?: AIHeadshotCheckItem[];
}

export async function reviewHeadshotWithAI(params: {
  mimeType: string;
  base64Data: string;
  locale: UILocale;
  mode?: 'cv' | 'passport';
  formatLabel?: string;
}): Promise<AIHeadshotReviewResult> {
  const res = await fetch('/api/ai/headshot-review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await readApiJson(
    res,
    params.locale === 'fr'
      ? 'Impossible d’analyser la photo pour le moment.'
      : 'Could not review the headshot right now.'
  );
  if (!res.ok || !payload.review) {
    throw new Error(
      String(
        payload.error ||
          (params.locale === 'fr'
            ? 'Impossible d’analyser la photo pour le moment.'
            : 'Could not review the headshot right now.')
      )
    );
  }
  return payload.review as AIHeadshotReviewResult;
}


