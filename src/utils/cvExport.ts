import { getDefaultSectionLabel, getFullName } from '../data/presets';
import { CoverLetterDocument, CVDocument, UILocale } from '../types/cv';

export function countDocumentWords(doc: CVDocument): number {
  const parts: string[] = [
    doc.personal.firstName,
    doc.personal.lastName,
    doc.personal.role,
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, e.description, ...e.highlights]),
    ...doc.internships.flatMap((e) => [e.role, e.company, e.description, ...e.highlights]),
    ...doc.education.flatMap((e) => [e.degree, e.institution, e.honors, e.notes]),
    ...doc.skills.flatMap((s) => [s.name, s.category]),
    ...doc.languages.flatMap((l) => [l.name, l.level]),
    ...doc.interests,
    ...doc.qualities,
    ...doc.courses.flatMap((c) => [c.title, c.subtitle, c.description]),
    ...doc.extracurricular.flatMap((c) => [c.title, c.subtitle, c.description]),
    ...doc.certifications.flatMap((c) => [c.title, c.subtitle, c.description]),
    ...doc.achievements.flatMap((c) => [c.title, c.subtitle, c.description]),
    ...doc.references.flatMap((r) => [r.name, r.organization]),
    ...doc.customSections.flatMap((s) => [
      s.title,
      ...s.items.flatMap((i) => [i.title, i.subtitle, i.description]),
    ]),
    doc.footerText,
  ];

  const text = parts.join(' ').trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function formatRelativeDate(iso: string, locale: UILocale = 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return locale === 'fr' ? 'Récent' : 'Recently';
  return date.toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function slugifyFilename(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'curriculum-vitae';
}

export function exportDocumentAsJSON(doc: CVDocument): void {
  const blob = new Blob([JSON.stringify(doc, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const baseName = getFullName(doc) || doc.title;
  triggerDownload(blob, `${slugifyFilename(baseName)}.vellum.json`);
}

export function exportDocumentAsMarkdown(doc: CVDocument, locale: UILocale = 'en'): void {
  const lines: string[] = [];
  const p = doc.personal;
  const fullName = getFullName(doc);

  lines.push(`# ${fullName || doc.title || 'Curriculum Vitae'}`);
  if (p.role) lines.push(`**${p.role}**`);

  const addressLine = [p.address, [p.postalCode, p.city].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');

  const contacts = [
    addressLine,
    p.email,
    p.phone,
    p.enabledOptionalFields.includes('website') ? p.website : '',
    p.enabledOptionalFields.includes('linkedin') ? p.linkedin : '',
    ...p.customFields.filter((f) => f.value.trim()).map((f) => `${f.label}: ${f.value}`),
  ].filter(Boolean);

  if (contacts.length > 0) {
    lines.push(contacts.join(' | '));
  }
  lines.push('');

  for (const key of doc.activeSections) {
    const label = getDefaultSectionLabel(key, locale, doc);

    if (key === 'summary' && doc.summary.trim()) {
      lines.push(`## ${label}`);
      lines.push(doc.summary.trim());
      lines.push('');
    } else if ((key === 'experience' || key === 'internships') && doc[key].length > 0) {
      lines.push(`## ${label}`);
      for (const item of doc[key]) {
        const range = [
          item.startDate,
          item.current ? (locale === 'fr' ? 'Présent' : 'Present') : item.endDate,
        ]
          .filter(Boolean)
          .join(' - ');
        lines.push(`### ${item.role}${item.company ? ` — ${item.company}` : ''}`);
        const meta = [item.location, range].filter(Boolean).join(' | ');
        if (meta) lines.push(`*${meta}*`);
        if (item.description.trim()) lines.push(item.description.trim());
        for (const bullet of item.highlights.filter((b) => b.trim())) {
          lines.push(`- ${bullet.trim()}`);
        }
        lines.push('');
      }
    } else if (key === 'education' && doc.education.length > 0) {
      lines.push(`## ${label}`);
      for (const edu of doc.education) {
        const range = [edu.startDate, edu.endDate].filter(Boolean).join(' - ');
        lines.push(`### ${edu.degree}${edu.institution ? ` — ${edu.institution}` : ''}`);
        const meta = [edu.location, range, edu.honors].filter(Boolean).join(' | ');
        if (meta) lines.push(`*${meta}*`);
        if (edu.notes.trim()) lines.push(edu.notes.trim());
        lines.push('');
      }
    } else if (key === 'skills' && doc.skills.length > 0) {
      lines.push(`## ${label}`);
      lines.push(
        doc.skills
          .filter((s) => s.name.trim())
          .map((s) => `${s.name}${s.level ? ` (${s.level})` : ''}`)
          .join(', ')
      );
      lines.push('');
    } else if (key === 'languages' && doc.languages.length > 0) {
      lines.push(`## ${label}`);
      lines.push(
        doc.languages
          .filter((l) => l.name.trim())
          .map((l) => `${l.name}${l.level ? ` — ${l.level}` : ''}`)
          .join(' · ')
      );
      lines.push('');
    } else if (key === 'interests' && doc.interests.length > 0) {
      lines.push(`## ${label}`);
      lines.push(doc.interests.filter(Boolean).join(', '));
      lines.push('');
    } else if (key === 'qualities' && doc.qualities.length > 0) {
      lines.push(`## ${label}`);
      lines.push(doc.qualities.filter(Boolean).join(', '));
      lines.push('');
    } else if (
      (key === 'courses' ||
        key === 'extracurricular' ||
        key === 'certifications' ||
        key === 'achievements') &&
      doc[key].length > 0
    ) {
      lines.push(`## ${label}`);
      for (const item of doc[key]) {
        lines.push(`### ${item.title}${item.date ? ` (${item.date})` : ''}`);
        if (item.subtitle) lines.push(`*${item.subtitle}*`);
        if (item.description) lines.push(item.description);
        lines.push('');
      }
    } else if (key === 'references' && doc.references.length > 0) {
      lines.push(`## ${label}`);
      for (const ref of doc.references) {
        const details = [ref.organization, ref.email, ref.phone].filter(Boolean).join(' · ');
        lines.push(`- **${ref.name}**${details ? ` — ${details}` : ''}`);
      }
      lines.push('');
    } else if (key.startsWith('custom_')) {
      const sec = doc.customSections.find((c) => c.id === key);
      if (sec && sec.items.length > 0) {
        lines.push(`## ${sec.title}`);
        for (const item of sec.items) {
          lines.push(`### ${item.title}${item.date ? ` (${item.date})` : ''}`);
          if (item.subtitle) lines.push(`*${item.subtitle}*`);
          if (item.description) lines.push(item.description);
          lines.push('');
        }
      }
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const baseName = fullName || doc.title;
  triggerDownload(blob, `${slugifyFilename(baseName)}.md`);
}

export function exportLetterAsJSON(letter: CoverLetterDocument): void {
  const blob = new Blob([JSON.stringify(letter, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const baseName = letter.title || 'cover-letter';
  triggerDownload(blob, `${slugifyFilename(baseName)}.letter.json`);
}

export function exportLetterAsMarkdown(letter: CoverLetterDocument): void {
  const lines: string[] = [];
  const fullName = `${letter.personal.firstName} ${letter.personal.lastName}`.trim();
  if (fullName) lines.push(`# ${fullName}`);
  if (letter.personal.role) lines.push(`**${letter.personal.role}**`);

  const contacts = [
    letter.personal.address,
    [letter.personal.postalCode, letter.personal.city].filter(Boolean).join(' '),
    letter.personal.email,
    letter.personal.phone,
  ].filter(Boolean);
  if (contacts.length > 0) lines.push(contacts.join(' | '));
  lines.push('');

  const recipientLines = [
    letter.recipient.contactName,
    letter.recipient.company,
    letter.recipient.department,
    letter.recipient.address,
    [letter.recipient.postalCode, letter.recipient.city].filter(Boolean).join(' '),
  ].filter(Boolean);
  if (recipientLines.length > 0) {
    lines.push(...recipientLines);
    lines.push('');
  }

  const dateLocation = [letter.city, letter.date].filter(Boolean).join(', ');
  if (dateLocation) {
    lines.push(dateLocation);
    lines.push('');
  }

  if (letter.subject) {
    lines.push(`**${letter.subject}**`);
    lines.push('');
  }
  if (letter.greeting) {
    lines.push(letter.greeting);
    lines.push('');
  }
  if (letter.body) {
    lines.push(letter.body);
    lines.push('');
  }
  if (letter.closing) {
    lines.push(letter.closing);
    lines.push('');
  }
  if (letter.signatureName || fullName) {
    lines.push(letter.signatureName || fullName);
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const baseName = letter.title || fullName || 'cover-letter';
  triggerDownload(blob, `${slugifyFilename(baseName)}.md`);
}

export function parsePlainTextProfile(rawText: string): {
  firstName?: string;
  lastName?: string;
  role?: string;
  email?: string;
  phone?: string;
  city?: string;
  linkedin?: string;
  website?: string;
  summary?: string;
  skills?: string[];
  languages?: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = rawText.match(/(\+?\d[\d\s().-]{7,}\d)/);
  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s,;)]+/i);
  const websiteMatch = rawText.match(
    /(?:https?:\/\/)?(?:www\.)?(?!linkedin\.com)[a-z0-9-]+\.(?:com|io|dev|fr|se|org|studio|co)(?:\/[^\s]*)?/i
  );

  const nonMetaLines = lines.filter(
    (line) =>
      !line.includes('@') &&
      !line.toLowerCase().includes('linkedin.com') &&
      !line.match(/^\+?\d[\d\s().-]{7,}$/)
  );

  let firstName: string | undefined;
  let lastName: string | undefined;
  let role: string | undefined;
  let city: string | undefined;
  let summary: string | undefined;

  if (nonMetaLines.length > 0) {
    const first = nonMetaLines[0].replace(/^#+\s*/, '').trim();
    const parts = first.split(/\s+/);
    if (parts.length >= 2 && parts.length <= 4 && first.length < 44) {
      firstName = parts[0];
      lastName = parts.slice(1).join(' ');
      if (nonMetaLines[1] && nonMetaLines[1].length < 90) {
        role = nonMetaLines[1].replace(/^\*+|\*+$/g, '').trim();
      }
      if (
        nonMetaLines[2] &&
        nonMetaLines[2].length < 48 &&
        nonMetaLines[2].includes(',') &&
        !/^(about|summary|profil|experience|education)/i.test(nonMetaLines[2])
      ) {
        city = nonMetaLines[2].split(',')[0].trim();
      }
    } else if (first.length < 90) {
      role = first;
    }
  }

  const aboutIndex = lines.findIndex((l) =>
    /^(about|summary|profil|profile|infos)\s*:?$/i.test(l)
  );
  if (aboutIndex !== -1 && lines[aboutIndex + 1]) {
    summary = lines.slice(aboutIndex + 1, aboutIndex + 4).join(' ');
  } else if (nonMetaLines.length > 2) {
    const longParagraph = nonMetaLines.find((l) => l.length > 75);
    if (longParagraph) summary = longParagraph;
  }

  const skillsIdx = lines.findIndex((l) => /^(skills|compétences|competences)\s*:?$/i.test(l));
  let skills: string[] | undefined;
  if (skillsIdx !== -1 && lines[skillsIdx + 1]) {
    skills = lines[skillsIdx + 1]
      .replace(/^[-•*]\s*/, '')
      .split(/[,·|]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 1 && item.length < 40);
  }

  const langIdx = lines.findIndex((l) => /^(languages|langues)\s*:?$/i.test(l));
  let languages: string[] | undefined;
  if (langIdx !== -1 && lines[langIdx + 1]) {
    languages = lines[langIdx + 1]
      .replace(/^[-•*]\s*/, '')
      .split(/[,·|]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 1 && item.length < 35);
  }

  return {
    firstName,
    lastName,
    role,
    email: emailMatch?.[0],
    phone: phoneMatch?.[0]?.trim(),
    city,
    linkedin: linkedinMatch?.[0],
    website: websiteMatch?.[0],
    summary,
    skills,
    languages,
  };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
