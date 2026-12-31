import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { GoogleGenAI } from '@google/genai';
import {
  DuplicateEmailError,
  PersistenceStore,
  type StoredCommunityTemplate,
  type StoredSession,
  type StoredUser,
  type WorkspaceSnapshot,
} from './server/supabaseStore.js';
import {
  cleanEnvValue,
  GEMINI_PRIMARY_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from './server/config/env.js';
import { validateSafeRemoteUrl } from './server/utils/urlSecurity.js';
import {
  createRateLimiter,
  securityHeadersMiddleware,
} from './server/middleware/security.js';
import { requestLoggerMiddleware } from './server/middleware/requestLogger.js';

const __filename =
  typeof import.meta !== 'undefined' && typeof import.meta.url === 'string'
    ? fileURLToPath(import.meta.url)
    : '';
const __dirname = __filename ? path.dirname(__filename) : process.cwd();
const persistence = new PersistenceStore(__dirname);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function xmlToReadableText(xml: string): string {
  return decodeXmlEntities(
    xml
      .replace(/<w:tab\b[^>]*\/>/gi, '\t')
      .replace(/<w:br\b[^>]*\/>/gi, '\n')
      .replace(/<w:cr\b[^>]*\/>/gi, '\n')
      .replace(/<\/w:p>/gi, '\n')
      .replace(/<\/w:tr>/gi, '\n')
      .replace(/<\/w:tc>/gi, ' | ')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractZipEntryBuffers(zipBuffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Locate End of Central Directory record (EOCD: 0x06054b50)
  let eocdOffset = -1;
  const searchStart = Math.max(0, zipBuffer.length - 65558);
  for (let i = zipBuffer.length - 22; i >= searchStart; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return entries;

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries && cdOffset + 46 <= zipBuffer.length; i++) {
    if (zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const method = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);

    const fileName = zipBuffer
      .slice(cdOffset + 46, cdOffset + 46 + nameLen)
      .toString('utf8');
    cdOffset += 46 + nameLen + extraLen + commentLen;

    const isTarget =
      fileName === 'word/document.xml' ||
      /^word\/header\d*\.xml$/i.test(fileName) ||
      /^word\/footer\d*\.xml$/i.test(fileName) ||
      /^word\/footnotes\.xml$/i.test(fileName) ||
      /^word\/endnotes\.xml$/i.test(fileName) ||
      /^word\/diagrams\/data\d*\.xml$/i.test(fileName);
    if (!isTarget) continue;
    if (localHeaderOffset + 30 > zipBuffer.length) continue;
    if (zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = Math.min(zipBuffer.length, dataStart + compressedSize);
    const compressed = zipBuffer.slice(dataStart, dataEnd);

    if (method === 0) {
      entries.set(fileName, compressed);
    } else if (method === 8) {
      try {
        entries.set(fileName, zlib.inflateRawSync(compressed));
      } catch {
        // Skip unreadable/corrupted entry
      }
    }
  }
  return entries;
}

function extractDocxText(base64Data: string): string {
  const buf = Buffer.from(base64Data, 'base64');
  const entries = extractZipEntryBuffers(buf);
  const parts: string[] = [];
  const orderedNames = Array.from(entries.keys()).sort((a, b) => {
    const rank = (n: string) =>
      n.includes('header') ? 0 : n === 'word/document.xml' ? 1 : 2;
    return rank(a) - rank(b) || a.localeCompare(b);
  });
  for (const name of orderedNames) {
    const xmlBuf = entries.get(name);
    if (!xmlBuf) continue;
    const text = xmlToReadableText(xmlBuf.toString('utf8'));
    if (text) parts.push(text);
  }
  return parts.join('\n\n').trim();
}

function detectMimeFromBuffer(buf: Buffer): string | null {
  if (buf.length >= 4) {
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
      return 'application/pdf';
    }
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return 'image/png';
    }
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return 'image/jpeg';
    }
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
      return 'image/gif';
    }
    if (
      buf.length >= 12 &&
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'image/webp';
    }
    if (buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) {
      return 'application/msword';
    }
    if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
      return DOCX_MIME;
    }
  }
  return null;
}

function resolveServerMimeType(
  rawMime: string,
  fileName?: string,
  base64Data?: string
): string {
  const mime = (rawMime || '').trim().toLowerCase();
  const lowerName = (fileName || '').trim().toLowerCase();

  if (base64Data) {
    const headerBuf = Buffer.from(base64Data.slice(0, 64), 'base64');
    const sniffed = detectMimeFromBuffer(headerBuf);
    if (sniffed) return sniffed;
  }

  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.docx')) return DOCX_MIME;
  if (lowerName.endsWith('.doc')) return 'application/msword';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.gif')) return 'image/gif';
  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) return 'text/plain';

  if (mime === 'image/jpg') return 'image/jpeg';
  if (mime && mime !== 'application/octet-stream' && mime !== 'binary/octet-stream') {
    return mime;
  }
  return 'application/pdf';
}

function buildMultimodalContent(
  mimeType: string,
  base64Data: string,
  textFallback?: string
):
  | { type: 'image'; mime_type: string; data: string }
  | { type: 'document'; mime_type: string; data: string }
  | { type: 'text'; text: string } {
  if (mimeType.startsWith('image/')) {
    return { type: 'image', mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType, data: base64Data };
  }
  if (mimeType === 'application/pdf') {
    return { type: 'document', mime_type: 'application/pdf', data: base64Data };
  }
  const decoded =
    textFallback !== undefined
      ? textFallback
      : Buffer.from(base64Data, 'base64').toString('utf8');
  return { type: 'text', text: decoded };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key permission error. Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Processing failed. Please try a clearer image or PDF.',
  };
}

const EXTRACT_TEMPLATE_SCHEMA = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      description: 'Short descriptive name for this extracted CV template layout (2-4 words).',
    },
    description: {
      type: 'string',
      description: 'One concise sentence summarizing the visual layout structure with no personal text.',
    },
    layout: {
      type: 'string',
      enum: [
        'single-column',
        'left-sidebar',
        'right-sidebar',
        'top-banner-left-sidebar',
        'top-banner-single',
      ],
      description: 'Overall page architecture.',
    },
    sidebarWidth: {
      type: 'string',
      enum: ['narrow', 'medium', 'wide'],
      description: 'Width of the sidebar column if a sidebar layout is used.',
    },
    headerSurface: {
      type: 'string',
      enum: [
        'white',
        'offwhite',
        'stone',
        'slate',
        'charcoal',
        'navy',
        'cobalt',
        'teal',
        'forest',
        'burgundy',
        'terracotta',
        'plum',
        'espresso',
        'taupe',
      ],
      description: 'Background surface color of the top header/banner area.',
    },
    sidebarSurface: {
      type: 'string',
      enum: [
        'white',
        'offwhite',
        'stone',
        'slate',
        'charcoal',
        'navy',
        'cobalt',
        'teal',
        'forest',
        'burgundy',
        'terracotta',
        'plum',
        'espresso',
        'taupe',
      ],
      description: 'Background surface color of the sidebar rail (if any).',
    },
    accentSurface: {
      type: 'string',
      enum: [
        'charcoal',
        'navy',
        'cobalt',
        'teal',
        'forest',
        'burgundy',
        'terracotta',
        'plum',
        'espresso',
        'taupe',
        'slate',
      ],
      description: 'Primary accent ink color used for headings, borders, and highlights.',
    },
    headerAlign: {
      type: 'string',
      enum: ['left', 'center'],
      description: 'Text alignment of the header name and title.',
    },
    headingFont: {
      type: 'string',
      enum: ['editorial', 'swiss', 'technical'],
      description: 'Closest typographic character (editorial serif, swiss geometric sans, or technical mono accents).',
    },
    sectionStyle: {
      type: 'string',
      enum: ['underline', 'uppercase-rule', 'tinted-bar', 'minimal'],
      description: 'Visual treatment of section titles.',
    },
    photoShape: {
      type: 'string',
      enum: ['hidden', 'square', 'rounded', 'circle'],
      description: 'Detected photo container shape, or hidden if the template has no photo.',
    },
    sidebarSections: {
      type: 'array',
      items: {
        type: 'string',
        enum: [
          'summary',
          'education',
          'experience',
          'skills',
          'languages',
          'interests',
          'courses',
          'internships',
          'extracurricular',
          'references',
          'qualities',
          'certifications',
          'achievements',
        ],
      },
      description: 'Which sections belong in the sidebar column (if sidebar layout).',
    },
    density: {
      type: 'string',
      enum: ['compact', 'balanced', 'airy'],
      description: 'Detected vertical spacing density.',
    },
    photoBox: {
      type: 'object',
      description:
        'Normalized 0-1000 bounding box tightly framing the candidate portrait photo (ymin, xmin, ymax, xmax). If there is no human portrait photo on the CV, set all four values to 0.',
      properties: {
        ymin: { type: 'number' },
        xmin: { type: 'number' },
        ymax: { type: 'number' },
        xmax: { type: 'number' },
      },
      required: ['ymin', 'xmin', 'ymax', 'xmax'],
    },
  },
  required: [
    'name',
    'description',
    'layout',
    'sidebarWidth',
    'headerSurface',
    'sidebarSurface',
    'accentSurface',
    'headerAlign',
    'headingFont',
    'sectionStyle',
    'photoShape',
    'sidebarSections',
    'density',
  ],
};

const SIMPLE_ENTRY_ARRAY_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      subtitle: { type: 'string' },
      date: { type: 'string' },
      description: { type: 'string' },
    },
    required: ['title', 'subtitle', 'date', 'description'],
  },
};

const PARSE_DOCUMENT_SCHEMA = {
  type: 'object',
  properties: {
    firstName: {
      type: 'string',
      description: 'Given/first name(s) of the candidate.',
    },
    lastName: {
      type: 'string',
      description: 'Family/last name(s) of the candidate.',
    },
    role: {
      type: 'string',
      description: 'Headline, target job title, or profession shown beneath the name.',
    },
    email: { type: 'string' },
    phone: { type: 'string' },
    address: { type: 'string', description: 'Street address or neighborhood line.' },
    postalCode: { type: 'string' },
    city: { type: 'string', description: 'City (and country if listed alongside city).' },
    dateOfBirth: { type: 'string' },
    placeOfBirth: { type: 'string' },
    drivingLicense: { type: 'string', description: 'Driver license category/info (e.g. Permis B, Category B).' },
    licenseNumber: { type: 'string', description: 'Professional license/registration number if present.' },
    securityClearance: { type: 'string' },
    workAuthorization: { type: 'string', description: 'Visa status or work authorization if listed.' },
    availability: { type: 'string', description: 'Availability / notice period (e.g. Immediately, Disponibilité immédiate).' },
    gender: { type: 'string' },
    nationality: { type: 'string' },
    maritalStatus: { type: 'string', description: 'Marital/civil status (e.g. Single, Married, Célibataire).' },
    website: { type: 'string', description: 'Personal website, portfolio, or GitHub URL.' },
    linkedin: { type: 'string', description: 'LinkedIn profile URL or handle.' },
    customFields: {
      type: 'array',
      description:
        'Any extra personal/contact metadata from the header or sidebar that does not fit the fields above (e.g. GitHub, Behance, WhatsApp, Skype, Tax ID, Children, Religion, Passport, Military service).',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['label', 'value'],
      },
    },
    summary: {
      type: 'string',
      description:
        'Complete verbatim text of the Profile / Profil / About Me / À propos / Summary / Résumé / Objective / Objectif / Executive Summary / Career Statement section. Preserve all sentences.',
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          degree: { type: 'string' },
          institution: { type: 'string' },
          location: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          current: { type: 'boolean' },
          honors: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['degree', 'institution', 'location', 'startDate', 'endDate', 'current', 'honors', 'notes'],
      },
    },
    experience: {
      type: 'array',
      description: 'Paid employment / work history. Capture every single job entry and every bullet verbatim.',
      items: {
        type: 'object',
        properties: {
          role: { type: 'string' },
          company: { type: 'string' },
          location: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          current: { type: 'boolean' },
          description: {
            type: 'string',
            description: 'Short paragraph/overview text under this role (separate from bullet highlights).',
          },
          highlights: {
            type: 'array',
            description: 'Every responsibility/achievement bullet under this role, verbatim without shortening.',
            items: { type: 'string' },
          },
        },
        required: ['role', 'company', 'location', 'startDate', 'endDate', 'current', 'description', 'highlights'],
      },
    },
    internships: {
      type: 'array',
      description: 'Internships / Stages / Traineeships if listed in their own section.',
      items: {
        type: 'object',
        properties: {
          role: { type: 'string' },
          company: { type: 'string' },
          location: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          current: { type: 'boolean' },
          description: { type: 'string' },
          highlights: { type: 'array', items: { type: 'string' } },
        },
        required: ['role', 'company', 'location', 'startDate', 'endDate', 'current', 'description', 'highlights'],
      },
    },
    skills: {
      type: 'array',
      description: 'Every technical, domain, software, or hard skill listed anywhere on the CV.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string', description: 'Optional group/heading (e.g. Software, Clinical, Finance, Tools).' },
          level: { type: 'string', description: 'Proficiency level if shown (e.g. Expert, Advanced, Intermediate, Beginner, 80%).' },
        },
        required: ['name', 'category', 'level'],
      },
    },
    languages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          level: { type: 'string' },
        },
        required: ['name', 'level'],
      },
    },
    interests: {
      type: 'array',
      description: 'Hobbies, sports, and personal interests.',
      items: { type: 'string' },
    },
    qualities: {
      type: 'array',
      description: 'Personal qualities / traits / soft skills (e.g. Leadership, Teamwork, Rigor, Qualités).',
      items: { type: 'string' },
    },
    courses: {
      ...SIMPLE_ENTRY_ARRAY_SCHEMA,
      description: 'Courses, workshops, seminars, or training programs (Formations / Cours).',
    },
    extracurricular: {
      ...SIMPLE_ENTRY_ARRAY_SCHEMA,
      description: 'Volunteering, associations, clubs, community or extracurricular activities.',
    },
    certifications: {
      ...SIMPLE_ENTRY_ARRAY_SCHEMA,
      description: 'Certifications, licenses, accreditations, and diplomas.',
    },
    achievements: {
      ...SIMPLE_ENTRY_ARRAY_SCHEMA,
      description: 'Awards, honors, prizes, distinctions, or notable achievements.',
    },
    references: {
      type: 'array',
      description: 'Named professional or academic references and their contact info.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          organization: { type: 'string' },
          phone: { type: 'string' },
          email: { type: 'string' },
        },
        required: ['name', 'organization', 'phone', 'email'],
      },
    },
    signature: {
      type: 'object',
      description: 'Closing signature block if present at the bottom of the CV (e.g. "Done in Abidjan, 2026 — Name").',
      properties: {
        city: { type: 'string' },
        date: { type: 'string' },
        typedName: { type: 'string' },
      },
      required: ['city', 'date', 'typedName'],
    },
    footerText: {
      type: 'string',
      description: 'Footer statement, truth declaration, or disclaimer text at the bottom of the CV.',
    },
    customSections: {
      type: 'array',
      description:
        'Use this for ANY remaining section headings on the document that do not fit above (e.g. Projects, Publications, Patents, Conferences, Portfolio, Military Service, Tools, Associations). Preserve their exact heading title and all items so nothing from the document is dropped.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          items: SIMPLE_ENTRY_ARRAY_SCHEMA,
        },
        required: ['title', 'items'],
      },
    },
  },
  required: [
    'firstName',
    'lastName',
    'role',
    'email',
    'phone',
    'address',
    'postalCode',
    'city',
    'dateOfBirth',
    'placeOfBirth',
    'drivingLicense',
    'licenseNumber',
    'securityClearance',
    'workAuthorization',
    'availability',
    'gender',
    'nationality',
    'maritalStatus',
    'website',
    'linkedin',
    'customFields',
    'summary',
    'education',
    'experience',
    'internships',
    'skills',
    'languages',
    'interests',
    'qualities',
    'courses',
    'extracurricular',
    'certifications',
    'achievements',
    'references',
    'signature',
    'footerText',
    'customSections',
  ],
};

const PARSE_COVER_LETTER_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short descriptive title for this cover letter.' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    role: { type: 'string', description: 'Sender headline or job title.' },
    email: { type: 'string' },
    phone: { type: 'string' },
    address: { type: 'string' },
    postalCode: { type: 'string' },
    city: { type: 'string' },
    company: { type: 'string', description: 'Recipient company/organization name.' },
    contactName: { type: 'string', description: 'Recipient person or hiring manager name.' },
    department: { type: 'string', description: 'Recipient department or role title.' },
    recipientAddress: { type: 'string' },
    recipientPostalCode: { type: 'string' },
    recipientCity: { type: 'string' },
    date: { type: 'string', description: 'Letter date as printed.' },
    letterCity: { type: 'string', description: 'City listed in the dateline.' },
    subject: { type: 'string', description: 'Full subject / Re: / Objet line.' },
    greeting: { type: 'string', description: 'Opening salutation line.' },
    body: {
      type: 'string',
      description: 'Complete verbatim body text of the cover letter with paragraphs separated by blank lines (\\n\\n). Do not shorten or omit any paragraph.',
    },
    closing: { type: 'string', description: 'Closing/sign-off phrase.' },
    signatureName: { type: 'string', description: 'Printed name at the bottom signature.' },
  },
  required: [
    'title',
    'firstName',
    'lastName',
    'role',
    'email',
    'phone',
    'address',
    'postalCode',
    'city',
    'company',
    'contactName',
    'department',
    'recipientAddress',
    'recipientPostalCode',
    'recipientCity',
    'date',
    'letterCity',
    'subject',
    'greeting',
    'body',
    'closing',
    'signatureName',
  ],
};

const EXTRACT_LETTER_TEMPLATE_SCHEMA = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      description: 'Short descriptive name for this extracted cover letter letterhead layout (2-4 words).',
    },
    description: {
      type: 'string',
      description: 'One concise sentence summarizing the visual layout structure with no personal text.',
    },
    letterLayout: {
      type: 'string',
      enum: ['classic-header', 'split-banner', 'sidebar-accent', 'minimal-centered', 'boxed-frame'],
      description: 'Overall cover letter letterhead architecture.',
    },
    layout: {
      type: 'string',
      enum: ['single-column', 'left-sidebar', 'right-sidebar', 'top-banner-left-sidebar', 'top-banner-single'],
    },
    sidebarWidth: {
      type: 'string',
      enum: ['narrow', 'medium', 'wide'],
    },
    headerSurface: EXTRACT_TEMPLATE_SCHEMA.properties.headerSurface,
    sidebarSurface: EXTRACT_TEMPLATE_SCHEMA.properties.sidebarSurface,
    accentSurface: EXTRACT_TEMPLATE_SCHEMA.properties.accentSurface,
    headerAlign: {
      type: 'string',
      enum: ['left', 'center'],
    },
    headingFont: {
      type: 'string',
      enum: ['editorial', 'swiss', 'technical'],
    },
    sectionStyle: {
      type: 'string',
      enum: ['underline', 'uppercase-rule', 'tinted-bar', 'minimal'],
    },
    photoShape: {
      type: 'string',
      enum: ['hidden', 'square', 'rounded', 'circle'],
    },
    density: {
      type: 'string',
      enum: ['compact', 'balanced', 'airy'],
    },
  },
  required: [
    'name',
    'description',
    'letterLayout',
    'layout',
    'sidebarWidth',
    'headerSurface',
    'sidebarSurface',
    'accentSurface',
    'headerAlign',
    'headingFont',
    'sectionStyle',
    'photoShape',
    'density',
  ],
};

// Shared Community Templates validation rules (persisted via Supabase Postgres or .data/ fallback)

const ALLOWED_LAYOUTS = new Set([
  'single-column',
  'left-sidebar',
  'right-sidebar',
  'top-banner-left-sidebar',
  'top-banner-single',
]);
const ALLOWED_LETTER_LAYOUTS = new Set([
  'classic-header',
  'split-banner',
  'sidebar-accent',
  'minimal-centered',
  'boxed-frame',
]);
const ALLOWED_SIDEBAR_WIDTHS = new Set(['narrow', 'medium', 'wide']);
const ALLOWED_SURFACES = new Set([
  'white',
  'offwhite',
  'stone',
  'slate',
  'charcoal',
  'navy',
  'cobalt',
  'teal',
  'forest',
  'burgundy',
  'terracotta',
  'plum',
  'espresso',
  'taupe',
]);
const ALLOWED_FONTS = new Set(['editorial', 'swiss', 'technical']);
const ALLOWED_SECTION_STYLES = new Set(['underline', 'uppercase-rule', 'tinted-bar', 'minimal']);
const ALLOWED_PHOTO_SHAPES = new Set(['hidden', 'square', 'rounded', 'circle']);
const ALLOWED_DENSITIES = new Set(['compact', 'balanced', 'airy']);
const ALLOWED_SIDEBAR_SECTIONS = new Set([
  'summary',
  'education',
  'experience',
  'skills',
  'languages',
  'interests',
  'courses',
  'internships',
  'extracurricular',
  'references',
  'qualities',
  'certifications',
  'achievements',
]);

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function tokensEqual(rawToken: string, storedHash: string): boolean {
  const candidate = Buffer.from(hashToken(rawToken), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function toPublicTemplate(tpl: StoredCommunityTemplate) {
  const { ownerTokenHash: _omit, ...safe } = tpl;
  return safe;
}

function sanitizeIncomingTemplate(input: Record<string, unknown>, ownerToken: string): StoredCommunityTemplate | null {
  const kind: 'cv' | 'letter' = input.kind === 'letter' ? 'letter' : 'cv';
  const name = clampString(input.name, 64, kind === 'letter' ? 'Shared Letter Template' : 'Shared CV Template');
  const description = clampString(
    input.description,
    240,
    kind === 'letter'
      ? 'Extracted cover letter layout shared by the community.'
      : 'Extracted blank CV layout shared by the community.'
  );
  const rawCreatorId = clampString(input.createdById, 24, 'COMMUNITY');
  const createdById = /^[A-Za-z0-9_-]{3,24}$/.test(rawCreatorId) ? rawCreatorId : 'COMMUNITY';
  const createdByName = clampString(input.createdByName, 40, 'Member');

  const layout = ALLOWED_LAYOUTS.has(String(input.layout)) ? String(input.layout) : 'left-sidebar';
  const letterLayout = ALLOWED_LETTER_LAYOUTS.has(String(input.letterLayout))
    ? String(input.letterLayout)
    : 'classic-header';
  const sidebarWidth = ALLOWED_SIDEBAR_WIDTHS.has(String(input.sidebarWidth))
    ? String(input.sidebarWidth)
    : 'medium';
  const headerSurface = ALLOWED_SURFACES.has(String(input.headerSurface))
    ? String(input.headerSurface)
    : 'white';
  const sidebarSurface = ALLOWED_SURFACES.has(String(input.sidebarSurface))
    ? String(input.sidebarSurface)
    : 'offwhite';
  const accentSurface = ALLOWED_SURFACES.has(String(input.accentSurface))
    ? String(input.accentSurface)
    : 'cobalt';
  const headerAlign: 'left' | 'center' = input.headerAlign === 'center' ? 'center' : 'left';
  const headingFont = ALLOWED_FONTS.has(String(input.headingFont))
    ? String(input.headingFont)
    : 'swiss';
  const sectionStyle = ALLOWED_SECTION_STYLES.has(String(input.sectionStyle))
    ? String(input.sectionStyle)
    : 'underline';
  const photoShape = ALLOWED_PHOTO_SHAPES.has(String(input.photoShape))
    ? String(input.photoShape)
    : 'rounded';
  const density = ALLOWED_DENSITIES.has(String(input.density))
    ? String(input.density)
    : 'balanced';

  const rawSections = Array.isArray(input.sidebarSections) ? input.sidebarSections : [];
  const sidebarSections = rawSections
    .map((s) => String(s))
    .filter((s) => ALLOWED_SIDEBAR_SECTIONS.has(s))
    .slice(0, 12);

  const uniqueSuffix = crypto.randomBytes(6).toString('hex');
  return {
    id: `extracted_${Date.now().toString(36)}_${uniqueSuffix}`,
    kind,
    name,
    description,
    createdAt: new Date().toISOString(),
    createdById,
    createdByName,
    isCommunity: true,
    layout,
    ...(kind === 'letter' ? { letterLayout } : {}),
    sidebarWidth,
    headerSurface,
    sidebarSurface,
    accentSurface,
    headerAlign,
    headingFont,
    sectionStyle,
    photoShape,
    sidebarSections: sidebarSections.length > 0 ? sidebarSections : ['skills', 'languages', 'interests'],
    density,
    ownerTokenHash: hashToken(ownerToken),
  };
}

const SESSION_COOKIE_NAME = 'vellum_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH = `${'0'.repeat(32)}:${crypto.scryptSync('vellum-dummy-pass', '0'.repeat(32), 64).toString('hex')}`;

function generateServerAccountId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `VL-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, keyBuf.length);
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}

function parseCookies(req: express.Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isSecureRequest(req: express.Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isSecureRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractRequestSessionToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length >= 20) return bearer;
  }
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken && cookieToken.length >= 20) return cookieToken;
  return null;
}

function isTrustedOrigin(req: express.Request): boolean {
  if (String(req.headers['x-requested-with'] || '') === 'Vellum') {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const host = String(req.headers.host || '').trim().toLowerCase();
    return originHost === forwardedHost || originHost === host;
  } catch {
    return false;
  }
}

function isValidEmail(email: string): boolean {
  return email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

async function getSessionStatus(
  req: express.Request
): Promise<
  | { status: 'valid'; user: StoredUser; tokenHash: string }
  | { status: 'replaced' }
  | { status: 'invalid' }
> {
  const token = extractRequestSessionToken(req);
  if (!token) return { status: 'invalid' };
  const tokenHash = hashSessionToken(token);
  return persistence.getSessionAndUserByTokenHash(tokenHash);
}

function sendUnauthorized(res: express.Response, status: 'replaced' | 'invalid'): void {
  if (status === 'replaced') {
    res.status(401).json({
      error:
        'You were signed out because your account reached its device limit on another device.',
      code: 'SESSION_REPLACED',
    });
    return;
  }
  res.status(401).json({ error: 'Not signed in.' });
}

const PRO_MAX_DEVICES = 5;

function sanitizeWorkspacePayload(raw: unknown): WorkspaceSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;

  const locale: 'en' | 'fr' = input.locale === 'fr' ? 'fr' : 'en';
  const documents = Array.isArray(input.documents) ? input.documents.slice(0, 150) : [];
  const letters = Array.isArray(input.letters) ? input.letters.slice(0, 150) : [];
  const localExtractedTemplates = Array.isArray(input.localExtractedTemplates)
    ? input.localExtractedTemplates.slice(0, 100)
    : [];

  const activeDocId =
    typeof input.activeDocId === 'string' ? input.activeDocId.slice(0, 120) : '';
  const activeLetterId =
    typeof input.activeLetterId === 'string' ? input.activeLetterId.slice(0, 120) : '';

  const ownerTokensMap: Record<string, string> = {};
  if (input.ownerTokensMap && typeof input.ownerTokensMap === 'object' && !Array.isArray(input.ownerTokensMap)) {
    for (const [k, v] of Object.entries(input.ownerTokensMap as Record<string, unknown>).slice(0, 200)) {
      if (typeof k === 'string' && k.length <= 120 && typeof v === 'string' && v.length <= 200) {
        ownerTokensMap[k] = v;
      }
    }
  }

  const profileDefaults: Record<string, unknown> = {};
  if (input.profileDefaults && typeof input.profileDefaults === 'object' && !Array.isArray(input.profileDefaults)) {
    const allowedKeys = [
      'firstName',
      'lastName',
      'role',
      'email',
      'phone',
      'address',
      'postalCode',
      'city',
      'photoUrl',
    ];
    for (const key of allowedKeys) {
      const val = (input.profileDefaults as Record<string, unknown>)[key];
      if (typeof val === 'string') {
        profileDefaults[key] = key === 'photoUrl' ? val.slice(0, 3_000_000) : val.slice(0, 300);
      }
    }
  }

  const legacyProUnlocked = Boolean(input.proUnlocked);
  const planTier: 'free' | 'pro' | 'yearly' =
    input.planTier === 'yearly'
      ? 'yearly'
      : input.planTier === 'pro'
      ? 'pro'
      : input.planTier === 'free'
      ? 'free'
      : legacyProUnlocked
      ? 'pro'
      : 'free';
  const proUnlocked = planTier !== 'free';
  const rawUploadCount = Number(input.uploadCount);
  const uploadCount =
    Number.isFinite(rawUploadCount) && rawUploadCount >= 0
      ? Math.min(100000, Math.floor(rawUploadCount))
      : 0;

  const paidExportIds = Array.isArray(input.paidExportIds)
    ? Array.from(
        new Set(
          input.paidExportIds
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120)
            .slice(0, 500)
        )
      )
    : [];

  let dailyUploads: { date: string; count: number } | undefined;
  if (input.dailyUploads && typeof input.dailyUploads === 'object' && !Array.isArray(input.dailyUploads)) {
    const du = input.dailyUploads as Record<string, unknown>;
    const dateStr = typeof du.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(du.date) ? du.date : '';
    const countNum = Number(du.count);
    if (dateStr && Number.isFinite(countNum) && countNum >= 0) {
      dailyUploads = { date: dateStr, count: Math.min(10000, Math.floor(countNum)) };
    }
  }

  let monthlyExtracts: { month: string; count: number } | undefined;
  if (
    input.monthlyExtracts &&
    typeof input.monthlyExtracts === 'object' &&
    !Array.isArray(input.monthlyExtracts)
  ) {
    const me = input.monthlyExtracts as Record<string, unknown>;
    const monthStr =
      typeof me.month === 'string' && /^\d{4}-\d{2}$/.test(me.month) ? me.month : '';
    const countNum = Number(me.count);
    if (monthStr && Number.isFinite(countNum) && countNum >= 0) {
      monthlyExtracts = { month: monthStr, count: Math.min(10000, Math.floor(countNum)) };
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    locale,
    documents,
    activeDocId,
    letters,
    activeLetterId,
    localExtractedTemplates,
    ownerTokensMap,
    profileDefaults,
    proUnlocked,
    planTier,
    uploadCount,
    ...(dailyUploads ? { dailyUploads } : {}),
    ...(monthlyExtracts ? { monthlyExtracts } : {}),
    paidExportIds,
  };
}

let persistenceInitPromise: Promise<unknown> | null = null;
function ensurePersistenceReady(): Promise<unknown> {
  if (!persistenceInitPromise) {
    persistenceInitPromise = persistence.init().catch((err) => {
      persistenceInitPromise = null;
      throw err;
    });
  }
  return persistenceInitPromise;
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(requestLoggerMiddleware);
  app.use(express.json({ limit: '25mb' }));
  app.use(
    (
      err: { type?: string; status?: number },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && (err.type === 'entity.too.large' || err.status === 413)) {
        res.status(413).json({
          error: 'File is too large to upload. Please use a file under 15 MB.',
        });
        return;
      }
      if (err && err.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'Invalid upload request payload.' });
        return;
      }
      next(err);
    }
  );

  // Rate limiting tiers (Stage 1 security baseline)
  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
  });
  const aiRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 45,
    keyPrefix: 'ai',
    message: 'AI request limit reached temporarily. Please wait a moment and try again.',
  });
  const generalApiLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 240,
    keyPrefix: 'api',
  });

  app.use('/api/auth/login', authRateLimiter);
  app.use('/api/auth/signup', authRateLimiter);
  app.use('/api/ai', aiRateLimiter);
  app.use('/api/extract-template', aiRateLimiter);
  app.use('/api/parse-document', aiRateLimiter);
  app.use('/api/parse-cover-letter', aiRateLimiter);
  app.use('/api/convert', aiRateLimiter);
  app.use('/api', generalApiLimiter);

  // Ensure Supabase / fallback storage probe runs once before handling API requests (works on Vercel serverless too)
  app.use('/api', async (_req, _res, next) => {
    try {
      await ensurePersistenceReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Storage & backend health status (never exposes secrets)
  app.get('/api/health', async (req, res) => {
    try {
      const storage = await persistence.getHealth(req.query.refresh === '1');
      res.json({
        ok: true,
        service: 'sweeto-docs-api',
        aiConfigured: isGeminiConfigured(),
        rateLimiting: true,
        uptimeSeconds: Math.round(process.uptime()),
        storage,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Health check failed.' });
    }
  });

  // Create a new user account with salted scrypt password hashing and HttpOnly session cookie
  app.post('/api/auth/signup', async (req, res) => {
    try {
      if (!isTrustedOrigin(req)) {
        res.status(403).json({ error: 'Request origin not allowed.' });
        return;
      }

      const rawProfile =
        req.body?.profile && typeof req.body.profile === 'object' && !Array.isArray(req.body.profile)
          ? (req.body.profile as Record<string, unknown>)
          : null;

      const firstName = String(rawProfile?.firstName ?? '').trim().slice(0, 80);
      const lastName = String(rawProfile?.lastName ?? '').trim().slice(0, 80);
      const role = String(rawProfile?.role ?? '').trim().slice(0, 120);
      const phone = String(rawProfile?.phone ?? '').trim().slice(0, 60);
      const address = String(rawProfile?.address ?? '').trim().slice(0, 200);
      const postalCode = String(rawProfile?.postalCode ?? '').trim().slice(0, 30);
      const city = String(rawProfile?.city ?? '').trim().slice(0, 100);

      const fallbackName = `${firstName} ${lastName}`.trim();
      const rawName = String(req.body?.displayName ?? fallbackName).trim();
      const rawEmail = String(req.body?.email ?? rawProfile?.email ?? '').trim().toLowerCase();
      const rawPassword = String(req.body?.password ?? '');

      if (!rawName || rawName.length < 2 || rawName.length > 160) {
        res.status(400).json({ error: 'Please enter your first and last name.' });
        return;
      }
      if (!isValidEmail(rawEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (rawProfile) {
        if (!firstName || !lastName || !phone || !address || !postalCode || !city) {
          res.status(400).json({ error: 'Please fill in all required profile fields.' });
          return;
        }
      }
      if (rawPassword.length < 8 || rawPassword.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const existing = await persistence.findUserByEmail(rawEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      let id = generateServerAccountId();
      while (await persistence.userIdExists(id)) {
        id = generateServerAccountId();
      }

      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id,
        email: rawEmail,
        displayName: rawName,
        passwordHash: hashPassword(rawPassword),
        createdAt: now,
      };

      const token = crypto.randomBytes(32).toString('base64url');
      const newSession: StoredSession = {
        tokenHash: hashSessionToken(token),
        userId: newUser.id,
        createdAt: now,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      };

      await persistence.createUserWithSession(newUser, newSession);

      const initialProfile = {
        firstName: firstName || rawName.split(/\s+/)[0] || '',
        lastName: lastName || rawName.split(/\s+/).slice(1).join(' '),
        role,
        email: rawEmail,
        phone,
        address,
        postalCode,
        city,
        photoUrl: '',
      };

      await persistence.saveUserWorkspaceSnapshot(newUser.id, {
        updatedAt: now,
        locale: 'en',
        documents: [],
        activeDocId: '',
        letters: [],
        activeLetterId: '',
        localExtractedTemplates: [],
        ownerTokensMap: {},
        profileDefaults: initialProfile,
        proUnlocked: false,
        planTier: 'free',
        uploadCount: 0,
        paidExportIds: [],
      });

      setSessionCookie(req, res, token);
      res.status(201).json({ user: toPublicUser(newUser), token, profile: initialProfile });
    } catch (err) {
      if (err instanceof DuplicateEmailError) {
        res.status(409).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Could not create your account. Please try again.' });
    }
  });

  // Sign in with email and password (generic error on failure to avoid account enumeration)
  app.post('/api/auth/login', async (req, res) => {
    try {
      if (!isTrustedOrigin(req)) {
        res.status(403).json({ error: 'Request origin not allowed.' });
        return;
      }

      const rawEmail = String(req.body?.email ?? '').trim().toLowerCase();
      const rawPassword = String(req.body?.password ?? '');

      if (!rawEmail || !rawPassword) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const user = await persistence.findUserByEmail(rawEmail);
      const valid = user
        ? verifyPassword(rawPassword, user.passwordHash)
        : verifyPassword(rawPassword, DUMMY_PASSWORD_HASH) && false;

      if (!user || !valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const now = new Date().toISOString();
      const wsSnapshot = await persistence.loadUserWorkspaceSnapshot(user.id);
      const userPlanTier: 'free' | 'pro' | 'yearly' =
        wsSnapshot?.planTier === 'yearly'
          ? 'yearly'
          : wsSnapshot?.planTier === 'pro'
          ? 'pro'
          : wsSnapshot?.planTier === 'free'
          ? 'free'
          : wsSnapshot?.proUnlocked
          ? 'pro'
          : 'free';
      const isUnlimitedDevices = userPlanTier === 'yearly';
      const maxDevices = isUnlimitedDevices
        ? null
        : userPlanTier === 'pro'
        ? PRO_MAX_DEVICES
        : 1;

      const token = crypto.randomBytes(32).toString('base64url');
      const { replacedOtherDevice, activeDeviceCount } =
        await persistence.createLoginSessionWithDeviceLimit({
          userId: user.id,
          newSession: {
            tokenHash: hashSessionToken(token),
            userId: user.id,
            createdAt: now,
            expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
          },
          maxDevices,
          nowIso: now,
        });

      setSessionCookie(req, res, token);
      res.json({
        user: toPublicUser(user),
        token,
        replacedOtherDevice,
        planTier: userPlanTier,
        maxDevices,
        activeDeviceCount,
      });
    } catch {
      res.status(500).json({ error: 'Could not sign in right now. Please try again.' });
    }
  });

  // Return currently authenticated user from session cookie or Bearer token
  app.get('/api/auth/me', async (req, res) => {
    try {
      const result = await getSessionStatus(req);
      if (result.status !== 'valid') {
        if (req.query.optional === '1') {
          res.json({
            authenticated: false,
            user: null,
            code: result.status === 'replaced' ? 'SESSION_REPLACED' : 'UNAUTHORIZED',
          });
          return;
        }
        sendUnauthorized(res, result.status);
        return;
      }
      res.json({ authenticated: true, user: toPublicUser(result.user) });
    } catch {
      res.status(500).json({ error: 'Could not verify session.' });
    }
  });

  // Revoke session token on the server and clear cookie
  app.post('/api/auth/logout', async (req, res) => {
    try {
      if (!isTrustedOrigin(req)) {
        res.status(403).json({ error: 'Request origin not allowed.' });
        return;
      }

      const token = extractRequestSessionToken(req);
      if (token) {
        const tokenHash = hashSessionToken(token);
        await persistence.deleteSessionByTokenHash(tokenHash);
      }
      clearSessionCookie(req, res);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Could not sign out right now.' });
    }
  });

  // Load the signed-in user's private synced workspace from the server
  app.get('/api/workspace', async (req, res) => {
    try {
      const auth = await getSessionStatus(req);
      if (auth.status !== 'valid') {
        sendUnauthorized(res, auth.status);
        return;
      }
      const workspace = await persistence.loadUserWorkspaceSnapshot(auth.user.id);
      res.json({ workspace });
    } catch {
      res.status(500).json({ error: 'Could not load your synced workspace.' });
    }
  });

  // Save the signed-in user's private workspace to the server (always scoped to authenticated user ID)
  app.put('/api/workspace', async (req, res) => {
    try {
      if (!isTrustedOrigin(req)) {
        res.status(403).json({ error: 'Request origin not allowed.' });
        return;
      }
      const auth = await getSessionStatus(req);
      if (auth.status !== 'valid') {
        sendUnauthorized(res, auth.status);
        return;
      }
      const sanitized = sanitizeWorkspacePayload(req.body?.workspace);
      if (!sanitized) {
        res.status(400).json({ error: 'Invalid workspace payload.' });
        return;
      }
      const ok = await persistence.saveUserWorkspaceSnapshot(auth.user.id, sanitized);
      if (!ok) {
        res.status(400).json({ error: 'Invalid account identifier.' });
        return;
      }
      res.json({ ok: true, updatedAt: sanitized.updatedAt });
    } catch {
      res.status(500).json({ error: 'Could not save your synced workspace.' });
    }
  });

  // Public read of all community-extracted CV and Cover Letter templates (no private user data exposed)
  app.get('/api/community-templates', async (_req, res) => {
    try {
      const list = (await persistence.listCommunityTemplates()).map(toPublicTemplate);
      res.json({ templates: list });
    } catch {
      res.status(500).json({ error: 'Could not load shared templates.' });
    }
  });

  // Publish an extracted CV or Cover Letter template so every user sees and can use it
  app.post('/api/community-templates', async (req, res) => {
    try {
      const raw = req.body?.template;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        res.status(400).json({ error: 'Invalid template payload.' });
        return;
      }

      const ownerToken = crypto.randomBytes(24).toString('hex');
      const record = sanitizeIncomingTemplate(raw as Record<string, unknown>, ownerToken);
      if (!record) {
        res.status(400).json({ error: 'Template validation failed.' });
        return;
      }

      await persistence.insertCommunityTemplate(record);

      res.status(201).json({
        template: toPublicTemplate(record),
        ownerToken,
      });
    } catch {
      res.status(500).json({ error: 'Could not save shared template.' });
    }
  });

  // Only the creator who holds the matching owner token may delete a shared template
  app.delete('/api/community-templates/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '');
      if (!/^extracted_[a-zA-Z0-9_-]{3,80}$/.test(id)) {
        res.status(400).json({ error: 'Invalid template ID.' });
        return;
      }

      const ownerToken = String(req.headers['x-owner-token'] || '');
      if (!ownerToken || ownerToken.length < 16) {
        res.status(401).json({ error: 'Missing ownership token.' });
        return;
      }

      const target = await persistence.getCommunityTemplateById(id);
      if (!target) {
        res.status(404).json({ error: 'Template not found.' });
        return;
      }

      if (!tokensEqual(ownerToken, target.ownerTokenHash)) {
        res.status(403).json({ error: 'Only the creator of this template can remove it.' });
        return;
      }

      await persistence.deleteCommunityTemplateById(id);
      res.json({ deleted: id });
    } catch {
      res.status(500).json({ error: 'Could not delete shared template.' });
    }
  });

  // Extract a clean text-free CV OR Cover Letter template blueprint from any uploaded image or PDF
  app.post('/api/extract-template', async (req, res) => {
    try {
      const { mimeType: rawMimeType, base64Data, kind, fileName } = req.body ?? {};
      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'Please upload a valid image (PNG, JPG, WebP) or PDF template.' });
        return;
      }

      const mimeType = resolveServerMimeType(
        typeof rawMimeType === 'string' ? rawMimeType : '',
        typeof fileName === 'string' ? fileName : undefined,
        base64Data
      );
      const allowed =
        mimeType.startsWith('image/') || mimeType === 'application/pdf';
      if (!allowed) {
        res.status(400).json({ error: 'Template extraction supports PNG, JPG, WebP, and PDF files.' });
        return;
      }

      const isLetter = kind === 'letter';
      const ai = getGeminiClient();
      const mediaBlock = buildMultimodalContent(mimeType, base64Data);

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: isLetter
          ? 'You are a precision cover letter letterhead designer. Inspect the uploaded cover letter visually and extract ONLY its structural layout (classic-header, split-banner, sidebar-accent, minimal-centered, or boxed-frame), color surfaces, accent color, font family feel, header alignment, photo shape, and spacing density. Strip and completely ignore all personal names, addresses, company names, and letter body text. Return strictly valid JSON matching the schema.'
          : 'You are a precision CV/resume layout designer. Inspect the uploaded CV template visually and extract ONLY its structural layout, column architecture, color surfaces, section styling, typography feel, photo container shape, and spacing density. Strip and completely ignore all personal text, names, and sample copy. Return strictly valid JSON matching the schema.',
        input: [
          mediaBlock,
          {
            type: 'text',
            text: isLetter
              ? 'Analyze the visual letterhead layout, banner/sidebar colors, accent color, font family feel, header alignment, and spacing density of this cover letter so it can be recreated as a clean blank reusable cover letter template with all text removed.'
              : 'Analyze the visual layout, header/sidebar colors, accent color, font family feel, section heading treatment, photo framing, and sidebar section grouping of this CV template so it can be recreated as a clean blank template with all text removed.',
          },
        ],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: isLetter ? EXTRACT_LETTER_TEMPLATE_SCHEMA : EXTRACT_TEMPLATE_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not extract a template layout from this file.' });
        return;
      }

      const template = JSON.parse(rawJson);
      res.json({ template: { ...template, kind: isLetter ? 'letter' : 'cv' } });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Parse an uploaded CV document (PDF, DOCX, Image, TXT, MD) into structured editable fields
  app.post('/api/parse-document', async (req, res) => {
    try {
      const { mimeType: rawMimeType, base64Data, textContent, fileName } = req.body ?? {};
      if (
        (!base64Data || typeof base64Data !== 'string') &&
        (!textContent || typeof textContent !== 'string')
      ) {
        res.status(400).json({ error: 'Please provide a valid document file to extract.' });
        return;
      }

      const resolvedMime =
        typeof textContent === 'string' && textContent.trim()
          ? 'text/plain'
          : resolveServerMimeType(
              typeof rawMimeType === 'string' ? rawMimeType : '',
              typeof fileName === 'string' ? fileName : undefined,
              typeof base64Data === 'string' ? base64Data : undefined
            );

      if (resolvedMime === 'application/msword') {
        res.status(400).json({
          error: 'Legacy .doc files are not supported. Please save your CV as .docx or .pdf and upload again.',
        });
        return;
      }

      let contentBlock:
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
        | { type: 'text'; text: string };

      if (typeof textContent === 'string' && textContent.trim()) {
        contentBlock = { type: 'text', text: textContent };
      } else if (resolvedMime === DOCX_MIME) {
        const extractedText = extractDocxText(String(base64Data));
        if (!extractedText) {
          res.status(400).json({
            error: 'Could not read text from this Word (.docx) file. Try saving it as a PDF and uploading again.',
          });
          return;
        }
        contentBlock = { type: 'text', text: extractedText };
      } else {
        contentBlock = buildMultimodalContent(resolvedMime, String(base64Data));
      }

      const ai = getGeminiClient();
      const canExtractVisualTemplate =
        contentBlock.type === 'image' || contentBlock.type === 'document';

      const dataPromise = ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are a thorough, exhaustive CV/resume parser. Your job is to extract EVERY SINGLE piece of text from EVERY page, column, sidebar, header, footer, and table of the uploaded document without skipping, summarizing, or shortening anything. Capture the Profile/Profil/About/À propos/Objective text verbatim in `summary`. Capture every personal detail (including date/place of birth, nationality, marital status, gender, driving license, availability, work authorization, links, and any extra info in `customFields`). Capture every work experience description paragraph verbatim in `description` AND any bullet list items in `highlights`, plus internships, education, skills (with category and level), languages, interests, qualities/soft skills, courses, extracurricular/volunteering, certifications, achievements/awards, references, signature line, and footer declaration. Any section heading that does not fit those fields MUST be preserved in `customSections` with its exact title and items. Never invent missing data; leave truly absent fields as empty strings or empty arrays. Format dates cleanly. Return strictly valid JSON matching the schema.',
        input: [
          contentBlock,
          {
            type: 'text',
            text: 'Extract 100% of the content from this document — every profile line, contact detail, sidebar item, role paragraph description, bullet point, section heading, reference, and footer — into the exact JSON schema so nothing is missing when the user edits it.',
          },
        ],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PARSE_DOCUMENT_SCHEMA,
        },
        store: false,
      });

      const templatePromise = canExtractVisualTemplate
        ? ai.interactions
            .create({
              model: 'gemini-3.5-flash-lite',
              system_instruction:
                'You are a precision CV/resume layout designer. Inspect the uploaded CV visually and extract its structural layout (left-sidebar, right-sidebar, top-banner-left-sidebar, top-banner-single, or single-column), closest color surfaces for headerSurface, sidebarSurface, and accentSurface (use espresso for dark brown and taupe for medium warm brown/tan so two-tone brown CVs preserve their contrast), sidebarWidth, headerAlign, headingFont, sectionStyle, photoShape, density, and sidebarSections in EXACT top-to-bottom visual order (include EVERY section visibly located in the sidebar, e.g. ["skills","education"]). Also return photoBox with tight normalized 0-1000 coordinates (ymin, xmin, ymax, xmax) around the candidate portrait photo ONLY (excluding outer decorative rings if possible, or all zeros if no portrait photo exists). Return strictly valid JSON matching the schema.',
              input: [
                contentBlock,
                {
                  type: 'text',
                  text: 'Match the visual layout, exact two-tone colors, photo shape, exact top-to-bottom sidebar section order, and portrait photo bounding box of this uploaded CV.',
                },
              ],
              generation_config: { thinking_level: 'minimal' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: EXTRACT_TEMPLATE_SCHEMA,
              },
              store: false,
            })
            .catch(() => null)
        : Promise.resolve(null);

      const [interaction, templateInteraction] = await Promise.all([
        dataPromise,
        templatePromise,
      ]);

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not read content from the uploaded document.' });
        return;
      }

      const data = JSON.parse(rawJson);
      let template: Record<string, unknown> | undefined;
      const rawTemplateJson = templateInteraction?.output_text?.trim();
      if (rawTemplateJson) {
        try {
          template = { ...JSON.parse(rawTemplateJson), kind: 'cv' };
        } catch {
          template = undefined;
        }
      }

      res.json({ data, ...(template ? { template } : {}) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Parse an uploaded Cover Letter (PDF, DOCX, Image, TXT, MD) into structured editable fields
  app.post('/api/parse-cover-letter', async (req, res) => {
    try {
      const { mimeType: rawMimeType, base64Data, textContent, fileName } = req.body ?? {};
      if (
        (!base64Data || typeof base64Data !== 'string') &&
        (!textContent || typeof textContent !== 'string')
      ) {
        res.status(400).json({ error: 'Please provide a valid cover letter file to read.' });
        return;
      }

      const resolvedMime =
        typeof textContent === 'string' && textContent.trim()
          ? 'text/plain'
          : resolveServerMimeType(
              typeof rawMimeType === 'string' ? rawMimeType : '',
              typeof fileName === 'string' ? fileName : undefined,
              typeof base64Data === 'string' ? base64Data : undefined
            );

      if (resolvedMime === 'application/msword') {
        res.status(400).json({
          error: 'Legacy .doc files are not supported. Please save your letter as .docx or .pdf and upload again.',
        });
        return;
      }

      let contentBlock:
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
        | { type: 'text'; text: string };

      if (typeof textContent === 'string' && textContent.trim()) {
        contentBlock = { type: 'text', text: textContent };
      } else if (resolvedMime === DOCX_MIME) {
        const extractedText = extractDocxText(String(base64Data));
        if (!extractedText) {
          res.status(400).json({
            error: 'Could not read text from this Word (.docx) file. Try saving it as a PDF and uploading again.',
          });
          return;
        }
        contentBlock = { type: 'text', text: extractedText };
      } else {
        contentBlock = buildMultimodalContent(resolvedMime, String(base64Data));
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are a thorough cover letter parser. Extract EVERY piece of real text from the uploaded cover letter verbatim — all sender contact details, recipient company/contact/department/address details, date, city, subject/Objet line, greeting, ALL body paragraphs verbatim (separated by blank lines \\n\\n without shortening or dropping anything), closing line, and signature name. Do not invent information that is not present; leave truly absent fields as empty strings. Return strictly valid JSON matching the schema.',
        input: [
          contentBlock,
          {
            type: 'text',
            text: 'Extract 100% of this cover letter verbatim into the structured JSON fields so nothing is missing when the user edits it.',
          },
        ],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PARSE_COVER_LETTER_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not read content from the uploaded cover letter.' });
        return;
      }

      const data = JSON.parse(rawJson);
      res.json({ data });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ── Guided AI Helpers (Drafting, Rewriting, Review, Tailoring, Assistant) ──

  const AI_REVIEW_SCHEMA = {
    type: 'object',
    properties: {
      score: { type: 'integer', description: 'Overall readiness score from 0 to 100.' },
      skillsScore: {
        type: 'integer',
        description: 'Skills coverage and relevance score from 0 to 100.',
      },
      formattingScore: {
        type: 'integer',
        description: 'Formatting, structure, visual clarity, and ATS readability score from 0 to 100.',
      },
      tailoringScore: {
        type: 'integer',
        description: 'Role positioning and job tailoring readiness score from 0 to 100.',
      },
      headline: { type: 'string', description: 'Short plain-language summary verdict.' },
      strengths: { type: 'array', items: { type: 'string' } },
      missingSkills: {
        type: 'array',
        description:
          '4 to 8 high-impact skills expected for the candidate target role or field that are currently missing from the CV. Return an empty array if not applicable.',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Concise 1-3 word skill name.' },
            category: { type: 'string', enum: ['technical', 'tool', 'soft'] },
            reason: {
              type: 'string',
              description: 'Short 1-sentence reason why hiring managers look for this skill.',
            },
          },
          required: ['name', 'category', 'reason'],
        },
      },
      formattingIssues: {
        type: 'array',
        description:
          '2 to 5 concrete formatting, layout, length, visual hierarchy, or ATS-readability checks based on the actual document content and formatting settings.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            section: {
              type: 'string',
              enum: [
                'personal',
                'summary',
                'experience',
                'education',
                'skills',
                'languages',
                'letter-body',
                'general',
              ],
            },
            severity: { type: 'string', enum: ['high', 'medium', 'tip'] },
            title: { type: 'string' },
            explanation: { type: 'string' },
            fix: {
              type: 'string',
              description: 'Exact practical formatting or structural fix the user can make right now.',
            },
          },
          required: ['id', 'section', 'severity', 'title', 'explanation', 'fix'],
        },
      },
      tailoringSuggestions: {
        type: 'array',
        description:
          '3 to 5 actionable job tailoring suggestions explaining how to align headlines, bullets, metrics, and keywords to target roles without fabricating facts.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            targetAngle: {
              type: 'string',
              description: 'Short label for the target role or positioning angle.',
            },
            title: { type: 'string' },
            action: {
              type: 'string',
              description: 'Concrete tailoring tweak grounded in the candidate real background.',
            },
            keywords: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 4 concise ATS keywords to weave into the document.',
            },
          },
          required: ['id', 'targetAngle', 'title', 'action', 'keywords'],
        },
      },
      issues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            section: {
              type: 'string',
              enum: [
                'personal',
                'summary',
                'experience',
                'education',
                'skills',
                'languages',
                'letter-body',
                'general',
              ],
            },
            severity: { type: 'string', enum: ['high', 'medium', 'tip'] },
            title: { type: 'string' },
            explanation: { type: 'string' },
            suggestion: { type: 'string' },
          },
          required: ['id', 'section', 'severity', 'title', 'explanation', 'suggestion'],
        },
      },
      suggestedSummary: {
        type: 'string',
        description:
          'Optional improved profile summary (for CV) or opening paragraph (for cover letter). Empty string if not applicable.',
      },
    },
    required: [
      'score',
      'skillsScore',
      'formattingScore',
      'tailoringScore',
      'headline',
      'strengths',
      'missingSkills',
      'formattingIssues',
      'tailoringSuggestions',
      'issues',
      'suggestedSummary',
    ],
  };

  const AI_TAILOR_CV_SCHEMA = {
    type: 'object',
    properties: {
      matchScore: { type: 'integer', description: 'Estimated role match score from 0 to 100.' },
      jobTitle: { type: 'string' },
      company: { type: 'string' },
      summary: { type: 'string', description: 'Tailored CV summary paragraph aligned with the job post.' },
      missingSkills: {
        type: 'array',
        items: { type: 'string' },
        description: 'Short skill names mentioned in the job post that are missing from the CV.',
      },
      tips: {
        type: 'array',
        items: { type: 'string' },
        description: '3 to 5 clear, actionable tweaks to better match the job ad.',
      },
    },
    required: ['matchScore', 'jobTitle', 'company', 'summary', 'missingSkills', 'tips'],
  };

  const summarizeDocForPrompt = (doc: unknown): string => {
    if (!doc || typeof doc !== 'object') return '';
    try {
      const text = JSON.stringify(doc);
      return text.length > 14000 ? `${text.slice(0, 14000)}...` : text;
    } catch {
      return '';
    }
  };

  app.post('/api/ai/draft-document', async (req, res) => {
    try {
      const { kind, notes, targetRole, company, locale, sourceCv } = req.body ?? {};
      const isLetter = kind === 'letter';
      const userNotes = typeof notes === 'string' ? notes.trim() : '';
      const roleStr = typeof targetRole === 'string' ? targetRole.trim() : '';
      const companyStr = typeof company === 'string' ? company.trim() : '';
      const lang = locale === 'fr' ? 'French' : 'English';

      if (!userNotes && !roleStr) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Écrivez quelques mots sur votre parcours ou le poste visé.'
              : 'Please write a short note about your background or target role.',
        });
        return;
      }

      const ai = getGeminiClient();
      const cvContext =
        isLetter && sourceCv ? `\n\nCandidate CV context (JSON):\n${summarizeDocForPrompt(sourceCv)}` : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: isLetter
          ? `You are a helpful career writer. Draft a clear, warm, natural, ready-to-edit cover letter in ${lang} based on the user's plain-language note and optional CV context. Do NOT invent fake diplomas, fake companies, or fake phone numbers; leave unknown personal/recipient contact fields as empty strings. Separate body paragraphs with blank lines (\\n\\n). Return strictly valid JSON matching the schema.`
          : `You are a helpful career writer. Turn the user's short plain-language note into a complete, clean, ready-to-edit CV in ${lang}. Write a crisp professional summary, realistic structured experience entries (only based on what the user mentioned — never fabricate degrees, employers, dates, or contact details the user didn't give), education, and relevant skills for the target role. Leave truly unknown contact fields as empty strings. Return strictly valid JSON matching the schema.`,
        input: isLetter
          ? `Target role: ${roleStr || '(infer from notes)'}\nCompany: ${companyStr || '(leave empty if unknown)'}\nUser note:\n${userNotes || 'Create a strong general cover letter.'}${cvContext}\n\nWrite the cover letter in ${lang}.`
          : `Target role: ${roleStr || '(infer from notes)'}\nUser note:\n${userNotes || `Create a starter CV template tailored for: ${roleStr}`}\n\nBuild the CV JSON in ${lang}.`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: isLetter ? PARSE_COVER_LETTER_SCHEMA : PARSE_DOCUMENT_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate a draft right now. Please try again.' });
        return;
      }

      res.json({ data: JSON.parse(rawJson), kind: isLetter ? 'letter' : 'cv' });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/rewrite', async (req, res) => {
    try {
      const { action, fieldType, text, context, locale } = req.body ?? {};
      const validActions = new Set(['write', 'improve', 'grammar', 'shorter', 'translate']);
      const safeAction = validActions.has(action) ? String(action) : 'improve';
      const sourceText = typeof text === 'string' ? text.trim() : '';
      const contextStr = typeof context === 'string' ? context.trim() : '';
      const outputLang = locale === 'fr' ? 'French' : 'English';

      if (safeAction !== 'write' && !sourceText) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Ajoutez d’abord un peu de texte à améliorer.'
              : 'Please write some text first so we can improve it.',
        });
        return;
      }

      const fieldHint =
        fieldType === 'summary'
          ? 'a concise 3-4 sentence CV profile summary'
          : fieldType === 'experience'
          ? 'a crisp 2-3 sentence work experience role description focusing on real impact'
          : fieldType === 'letter'
          ? 'a warm, clear cover letter body (2-4 short paragraphs separated by blank lines)'
          : 'a clear, concise CV bullet point';

      const taskInstruction =
        safeAction === 'write'
          ? `Write ${fieldHint} in ${outputLang} using ONLY the context provided. Never invent fake employers, degrees, or numbers.`
          : safeAction === 'grammar'
          ? `Fix spelling, grammar, and punctuation while keeping the original meaning and tone. Keep the same language as the input unless it is unclear.`
          : safeAction === 'shorter'
          ? `Make this text shorter, tighter, and easier to scan without losing key facts. Write in ${outputLang}.`
          : safeAction === 'translate'
          ? `Translate this text naturally and professionally into ${outputLang}, preserving all facts, names, and paragraph breaks.`
          : `Rewrite this text so it is clearer, more natural, and stronger for recruiters in ${outputLang}, without inventing new facts.`;

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `${taskInstruction} Return ONLY the final ready-to-use text with no quotes, no preamble, and no markdown headings or explanations.`,
        input: `${contextStr ? `Context:\n${contextStr}\n\n` : ''}${sourceText ? `Current text:\n${sourceText}` : 'Generate the initial draft from the context above.'}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const out = interaction.output_text?.trim();
      if (!out) {
        res.status(502).json({ error: 'Could not rewrite the text right now. Please try again.' });
        return;
      }

      res.json({ text: out });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/review', async (req, res) => {
    try {
      const { kind, document, locale } = req.body ?? {};
      const isLetter = kind === 'letter';
      const lang = locale === 'fr' ? 'French' : 'English';
      const docJson = summarizeDocForPrompt(document);

      if (!docJson) {
        res.status(400).json({ error: 'No document content provided to review.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_PRIMARY_MODEL,
        system_instruction: `You are an expert ATS recruiter and friendly career coach reviewing a ${isLetter ? 'cover letter' : 'CV'}. Write in clear, practical, encouraging ${lang} with zero fluff.
Audit four areas thoroughly and return strictly valid JSON matching the schema:
1. Scores: honest overall score (0-100), plus sub-scores for skillsScore, formattingScore, and tailoringScore, and 2-4 specific strengths.
2. missingSkills: 4-8 concise (1-3 word) high-impact skills expected for the candidate's target role/industry that are NOT already listed in their CV (never duplicate existing skills).
3. formattingIssues: 2-5 concrete layout, scannability, length, contact-info, date-consistency, bullet-structure, or ATS formatting findings grounded in the actual document and its formatting metadata (template, fontSize, pageMargin, density, paperSize, activeSections, word count, bullet counts).
4. tailoringSuggestions: 3-5 specific job-tailoring recommendations showing how to align headlines, experience bullets, quantifiable impact, and ATS keywords for target roles, plus a stronger ready-to-use ${isLetter ? 'opening paragraph' : 'profile summary'} in suggestedSummary (using ONLY real facts from the document, never inventing degrees, employers, or fake numbers).
5. issues: 2-4 top content improvements sorted by importance (high, medium, tip).`,
        input: `Analyze this ${isLetter ? 'cover letter' : 'CV'} JSON (including its formatting metadata) for missing skills, formatting issues, and job tailoring suggestions in ${lang}:\n${docJson}`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_REVIEW_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not analyze your document right now.' });
        return;
      }

      res.json({ review: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/tailor', async (req, res) => {
    try {
      const { mode, document, jobDescription, locale } = req.body ?? {};
      const isLetter = mode === 'letter';
      const lang = locale === 'fr' ? 'French' : 'English';
      const jobText = typeof jobDescription === 'string' ? jobDescription.trim() : '';

      if (jobText.length < 20) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Collez la description du poste (au moins quelques lignes).'
              : 'Please paste the job description (at least a few lines).',
        });
        return;
      }

      const docJson = summarizeDocForPrompt(document);
      const ai = getGeminiClient();

      if (isLetter) {
        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction: `You are a helpful career writer. Write a tailored, authentic cover letter in ${lang} matching the candidate's real background (from the CV JSON) to the pasted job description. Never fabricate degrees, employers, or fake dates. Separate body paragraphs with blank lines (\\n\\n). Return strictly valid JSON matching the schema.`,
          input: `Job description:\n${jobText.slice(0, 8000)}\n\nCandidate CV:\n${docJson || '(empty — write a clean editable placeholder-free draft focused on the job post)'}\n\nWrite the matching cover letter in ${lang}.`,
          generation_config: { thinking_level: 'minimal' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: PARSE_COVER_LETTER_SCHEMA,
          },
          store: false,
        });

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({ error: 'Could not draft a tailored cover letter right now.' });
          return;
        }
        res.json({ mode: 'letter', letter: JSON.parse(rawJson) });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are a practical career coach. Compare the candidate's CV against the pasted job description in ${lang}. Give a realistic matchScore (0-100), extract the jobTitle and company, write a tailored profile summary aligned with the job post (using only real candidate background), list missingSkills (concise 1-3 word skill names present in the job ad but missing from the CV), and provide 3-5 short, plain-language tips. Return strictly valid JSON matching the schema.`,
        input: `Job description:\n${jobText.slice(0, 8000)}\n\nCandidate CV:\n${docJson}`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_TAILOR_CV_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not analyze the job description right now.' });
        return;
      }
      res.json({ mode: 'cv', tailored: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const { message, history, context, locale } = req.body ?? {};
      const userMessage = typeof message === 'string' ? message.trim() : '';
      if (!userMessage) {
        res.status(400).json({ error: 'Please type a question first.' });
        return;
      }

      const lang = locale === 'fr' ? 'French' : 'English';
      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (m): m is { role: 'user' | 'assistant'; content: string } =>
                Boolean(
                  m &&
                    typeof m === 'object' &&
                    (m.role === 'user' || m.role === 'assistant') &&
                    typeof m.content === 'string' &&
                    m.content.trim()
                )
            )
            .slice(-8)
        : [];

      const historyText = safeHistory
        .map((m) => `${m.role === 'user' ? 'User' : 'Helper'}: ${m.content.trim()}`)
        .join('\n');

      const contextText =
        context && typeof context === 'object' ? summarizeDocForPrompt(context).slice(0, 4000) : '';

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are SWEETO DOCs's friendly document guide. Help everyday users (including first-time job seekers and students) understand how to write, organize, simplify, and polish CVs and cover letters in ${lang}. Keep every answer warm, plain, practical, and short (2-5 short sentences or up to 4 tiny bullet points). Avoid technical jargon. If the user asks about a specific field on their screen, explain what to write and give one simple example.`,
        input: `${contextText ? `Current workspace context:\n${contextText}\n\n` : ''}${historyText ? `Recent chat:\n${historyText}\n\n` : ''}User question:\n${userMessage}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Could not answer right now. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const AI_SECTION_GUIDE_SCHEMA = {
    type: 'object',
    properties: {
      explanation: {
        type: 'string',
        description: '1-2 short plain-language sentences explaining what to put in this section.',
      },
      tips: {
        type: 'array',
        items: { type: 'string' },
        description: '2-3 ultra-short practical tips.',
      },
      suggestions: {
        type: 'array',
        items: { type: 'string' },
        description: '3-5 ready-to-use tailored suggestions (skills, summary sentences, bullet ideas, hobbies, etc.) matched to the user role.',
      },
    },
    required: ['explanation', 'tips', 'suggestions'],
  };

  app.post('/api/ai/section-guide', async (req, res) => {
    try {
      const { sectionKey, sectionLabel, role, context, locale } = req.body ?? {};
      const lang = locale === 'fr' ? 'French' : 'English';
      const label = typeof sectionLabel === 'string' && sectionLabel.trim() ? sectionLabel.trim() : String(sectionKey || 'section');
      const roleStr = typeof role === 'string' ? role.trim() : '';
      const ctxStr = typeof context === 'string' ? context.trim().slice(0, 2000) : '';

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are a friendly, plain-language career guide explaining one CV or cover letter section/tab to a beginner in ${lang}. Explain simply what goes in "${label}", give 2-3 very short tips, and give 3-5 realistic, tailored suggestions the user can immediately use or adapt for their target role. For skills/languages/interests/qualities sections, make each suggestion a concise 1-3 word item. For summary/experience/letter sections, make each suggestion a short ready-to-use sentence or opening line. Never invent fake employers or phone numbers. Return strictly valid JSON matching the schema.`,
        input: `Section tab: ${label} (key: ${String(sectionKey || '')})\nTarget role: ${roleStr || 'General / Entry-level'}\n${ctxStr ? `User document context:\n${ctxStr}\n` : ''}\nRespond in ${lang}.`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_SECTION_GUIDE_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate suggestions right now.' });
        return;
      }

      res.json({ guide: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ── Application & Free Career Tools (Resignation Letter, Skills, Summary, Headshot Coach) ──

  const AI_RESIGNATION_SCHEMA = {
    type: 'object',
    properties: {
      subject: { type: 'string', description: 'Formal subject line for the resignation letter.' },
      greeting: { type: 'string', description: 'Salutation line addressed to the manager.' },
      body: {
        type: 'string',
        description: 'Clear 3-4 short paragraphs separated by blank lines (\\n\\n).',
      },
      closing: { type: 'string', description: 'Polite sign-off line (without signature name).' },
    },
    required: ['subject', 'greeting', 'body', 'closing'],
  };

  app.post('/api/ai/resignation-letter', async (req, res) => {
    try {
      const body = req.body ?? {};
      const fullName = clampString(body.fullName, 120);
      const jobTitle = clampString(body.jobTitle, 120);
      const company = clampString(body.company, 140);
      const managerName = clampString(body.managerName, 120);
      const lastDay = clampString(body.lastDay, 60);
      const noticePeriod = clampString(body.noticePeriod, 60);
      const reason = clampString(body.reason, 400);
      const handover = clampString(body.handover, 400);
      const validTones = new Set(['formal', 'grateful', 'direct']);
      const tone = validTones.has(body.tone) ? String(body.tone) : 'grateful';
      const lang = body.locale === 'fr' ? 'French' : 'English';

      if (!jobTitle && !company) {
        res.status(400).json({
          error:
            body.locale === 'fr'
              ? 'Indiquez au moins votre poste ou le nom de votre entreprise.'
              : 'Please enter at least your job title or company name.',
        });
        return;
      }

      const toneGuide =
        tone === 'formal'
          ? 'strictly formal, courteous, and standard HR compliant'
          : tone === 'direct'
          ? 'short, polite, clear, and direct (2-3 crisp paragraphs)'
          : 'warm, professional, and genuinely grateful while remaining clear about the departure';

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are a professional HR and career writing assistant. Draft a clean, respectful, ready-to-send resignation letter in ${lang} with a ${toneGuide} tone. Use ONLY the facts provided — never invent dates, salary details, or fake company details. Separate body paragraphs with blank lines (\\n\\n). Return strictly valid JSON matching the schema.`,
        input: [
          `Employee name: ${fullName || '(not provided)'}`,
          `Current role: ${jobTitle || '(not provided)'}`,
          `Company: ${company || '(not provided)'}`,
          `Manager / Recipient: ${managerName || '(Hiring Manager / HR)'}`,
          `Last working day: ${lastDay || '(to be confirmed)'}`,
          `Notice period: ${noticePeriod || '(standard notice)'}`,
          reason ? `Optional reason: ${reason}` : '',
          handover ? `Transition / handover note: ${handover}` : '',
          `Write the resignation letter in ${lang}.`,
        ]
          .filter(Boolean)
          .join('\n'),
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_RESIGNATION_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not draft the resignation letter right now.' });
        return;
      }
      res.json({ letter: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const AI_SKILLS_GEN_SCHEMA = {
    type: 'object',
    properties: {
      hardSkills: {
        type: 'array',
        items: { type: 'string' },
        description: '6 to 10 concrete job-specific technical or core hard skills (1-3 words each).',
      },
      softSkills: {
        type: 'array',
        items: { type: 'string' },
        description: '4 to 6 strong workplace / interpersonal skills (1-3 words each).',
      },
      tools: {
        type: 'array',
        items: { type: 'string' },
        description: '4 to 8 real software, tools, frameworks, or methods used in this role.',
      },
    },
    required: ['hardSkills', 'softSkills', 'tools'],
  };

  app.post('/api/ai/generate-skills', async (req, res) => {
    try {
      const body = req.body ?? {};
      const role = clampString(body.role, 120);
      const industry = clampString(body.industry, 100);
      const validLevels = new Set(['entry', 'mid', 'senior']);
      const level = validLevels.has(body.level) ? String(body.level) : 'mid';
      const lang = body.locale === 'fr' ? 'French' : 'English';

      if (!role) {
        res.status(400).json({
          error:
            body.locale === 'fr'
              ? 'Entrez un intitulé de poste (ex. Comptable, Développeur, Infirmier).'
              : 'Please enter a target job title (e.g., Accountant, Developer, Nurse).',
        });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are an expert CV recruiter. Generate high-impact, ATS-friendly CV skills in ${lang} tailored to the user's target role and seniority. Keep every skill crisp (1 to 3 words, no sentences, no duplicates across lists). Return strictly valid JSON matching the schema.`,
        input: `Target job title: ${role}\nExperience level: ${level}\n${industry ? `Industry / focus: ${industry}\n` : ''}Respond in ${lang}.`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_SKILLS_GEN_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate skills right now.' });
        return;
      }
      res.json({ skills: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const AI_SUMMARY_GEN_SCHEMA = {
    type: 'object',
    properties: {
      options: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            label: { type: 'string', description: 'Short 2-3 word style label (e.g. Impact-Focused, Concise, Warm & Modern).' },
            text: { type: 'string', description: 'Polished 2-4 sentence CV profile summary ready to paste.' },
          },
          required: ['label', 'text'],
        },
        description: 'Exactly 3 distinct CV summary options.',
      },
    },
    required: ['options'],
  };

  app.post('/api/ai/generate-summary', async (req, res) => {
    try {
      const body = req.body ?? {};
      const role = clampString(body.role, 120);
      const years = clampString(body.years, 40);
      const strengths = clampString(body.strengths, 500);
      const validTones = new Set(['confident', 'concise', 'career-change', 'student']);
      const tone = validTones.has(body.tone) ? String(body.tone) : 'confident';
      const lang = body.locale === 'fr' ? 'French' : 'English';

      if (!role && !strengths) {
        res.status(400).json({
          error:
            body.locale === 'fr'
              ? 'Indiquez votre poste visé ou vos points forts.'
              : 'Please enter your target role or key strengths.',
        });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: `You are an expert CV writer. Write 3 distinct, natural, ready-to-use CV profile summaries (2 to 4 crisp sentences each) in ${lang}. Base them strictly on the user's real background — never invent fake employers, degrees, or fabricated percentages. Return strictly valid JSON matching the schema.`,
        input: `Target role: ${role || '(general)'}\nExperience: ${years || '(not specified)'}\nPreferred style: ${tone}\nKey skills / achievements:\n${strengths || '(keep general and easy to customize)'}\n\nWrite 3 distinct options in ${lang}.`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_SUMMARY_GEN_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate CV summaries right now.' });
        return;
      }
      res.json({ result: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const AI_HEADSHOT_REVIEW_SCHEMA = {
    type: 'object',
    properties: {
      score: { type: 'integer', description: 'Portrait readiness score from 0 to 100.' },
      verdict: { type: 'string', description: 'Short 1-sentence plain-language verdict.' },
      tips: {
        type: 'array',
        items: { type: 'string' },
        description: '2 to 4 short, practical tips on lighting, framing, or background.',
      },
      checks: {
        type: 'array',
        description: '4 to 5 concise visual compliance checks.',
        items: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            pass: { type: 'boolean' },
            note: { type: 'string' },
          },
          required: ['label', 'pass', 'note'],
        },
      },
    },
    required: ['score', 'verdict', 'tips'],
  };

  app.post('/api/ai/headshot-review', async (req, res) => {
    try {
      const { mimeType, base64Data, locale, mode, formatLabel } = req.body ?? {};
      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const safeMime = typeof mimeType === 'string' && allowedMimes.has(mimeType) ? mimeType : '';
      const cleanBase64 = typeof base64Data === 'string' ? base64Data.trim() : '';
      const lang = locale === 'fr' ? 'French' : 'English';
      const isPassport = mode === 'passport';
      const safeFormat = typeof formatLabel === 'string' ? formatLabel.slice(0, 60).trim() : '';

      if (!safeMime || !cleanBase64 || cleanBase64.length > 8_000_000) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Importez d’abord une photo JPG, PNG ou WebP (max 6 Mo).'
              : 'Please upload a JPG, PNG, or WebP photo first (max 6 MB).',
        });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: isPassport
          ? `You are an official ICAO / biometric passport & ID photo compliance specialist reviewing a photo in ${lang}. Focus ONLY on photographic compliance: plain uniform background (no clutter/patterns), even lighting without harsh shadows/glare, centered head with proper headroom and face-height ratio (~70-80%), neutral expression with open unobstructed eyes looking straight ahead, and sharp natural focus (no heavy filters or vignette). Return strictly valid JSON with score (0-100), concise verdict, 2-3 actionable tips, and 5 concise checks items (Background, Lighting, Framing & Headroom, Expression & Eyes, Sharpness & Natural Tone — written in ${lang}).`
          : `You are a friendly corporate portrait photographer reviewing a candidate's CV headshot in ${lang}. Focus ONLY on photographic quality (lighting, framing/headroom, clarity, neutral background, professional posture). Be kind, constructive, and concise. Return strictly valid JSON matching the schema with score, verdict, tips, and 4 concise checks items written in ${lang}.`,
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: isPassport
              ? `Check this photo for official passport / ID compliance${safeFormat ? ` (${safeFormat})` : ''} in ${lang}.`
              : `Evaluate this portrait for a professional CV / LinkedIn profile in ${lang}.`,
          },
        ],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_HEADSHOT_REVIEW_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not analyze the headshot right now.' });
        return;
      }
      res.json({ review: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ── Document & PDF Converter Endpoints (PDF/Image -> Word .docx, Word .docx -> PDF) ──

  const CONVERT_TO_DOCX_SCHEMA = {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description:
          'Main document title if there is a single centered/top title (e.g. "BULLETIN DE PAIE"), otherwise empty string if already captured in a columns header block.',
      },
      subtitle: {
        type: 'string',
        description: 'Optional subtitle or period line directly under the title (e.g. "AOÛT 2026").',
      },
      accentHex: {
        type: 'string',
        description: 'Primary brand/header hex color seen in the document (e.g. "#0F244D"), or "#0F244D".',
      },
      blocks: {
        type: 'array',
        description:
          'Ordered document layout blocks from top to bottom preserving tables, 2-column headers/boxes, summary callouts, alignments, and every single visible word and number.',
        items: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: [
                'heading',
                'subheading',
                'paragraph',
                'bullet',
                'columns',
                'table',
                'callout',
                'divider',
              ],
            },
            text: {
              type: 'string',
              description: 'Primary text for heading, subheading, paragraph, bullet, or left label of callout.',
            },
            rightText: {
              type: 'string',
              description: 'Right-aligned value for callout blocks (e.g. "301 510 FCFA").',
            },
            align: {
              type: 'string',
              enum: ['left', 'center', 'right'],
              description: 'Text alignment matching the original document.',
            },
            bold: { type: 'boolean' },
            leftLines: {
              type: 'array',
              items: { type: 'string' },
              description: 'For "columns" blocks: ordered lines appearing on the left side.',
            },
            rightLines: {
              type: 'array',
              items: { type: 'string' },
              description: 'For "columns" blocks: ordered lines appearing on the right side.',
            },
            rightBoxed: {
              type: 'boolean',
              description:
                'For "columns" blocks: true when the right side is inside a bordered or shaded box (such as recipient/employee address box).',
            },
            headers: {
              type: 'array',
              items: { type: 'string' },
              description: 'For "table" blocks: exact column header labels from left to right.',
            },
            rows: {
              type: 'array',
              items: {
                type: 'array',
                items: { type: 'string' },
              },
              description:
                'For "table" blocks: each row is an array of cell strings with the exact same number of columns as headers. Use "" for empty cells so columns stay aligned!',
            },
            alignments: {
              type: 'array',
              items: { type: 'string', enum: ['left', 'center', 'right'] },
              description:
                'For "table" blocks: per-column alignment (use "right" for numeric/currency/rate columns and "left" for descriptions).',
            },
            highlightLastRow: {
              type: 'boolean',
              description: 'For "table" blocks: true when the last row is a totals/subtotal row.',
            },
          },
          required: ['type'],
        },
      },
    },
    required: ['title', 'blocks'],
  };

  app.post('/api/convert/extract-document', async (req, res) => {
    try {
      const { mimeType: rawMimeType, base64Data, fileName, locale } = req.body ?? {};
      const cleanBase64 = typeof base64Data === 'string' ? base64Data.trim() : '';
      if (!cleanBase64 || cleanBase64.length > 15_000_000) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Veuillez importer un fichier PDF ou image valide (max 10 Mo).'
              : 'Please upload a valid PDF or image file (max 10 MB).',
        });
        return;
      }

      const resolvedMime = resolveServerMimeType(
        typeof rawMimeType === 'string' ? rawMimeType : '',
        typeof fileName === 'string' ? fileName : undefined,
        cleanBase64
      );

      const allowedConvertMimes = new Set([
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
      ]);
      if (!allowedConvertMimes.has(resolvedMime)) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Formats acceptés : PDF, JPG, PNG ou WebP.'
              : 'Supported formats: PDF, JPG, PNG, or WebP.',
        });
        return;
      }

      const contentBlock = buildMultimodalContent(resolvedMime, cleanBase64);
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are an expert layout-preserving PDF-to-Word document converter. Reconstruct the uploaded PDF or image faithfully into structured Microsoft Word layout blocks so the Word document closely matches the original visual appearance: ' +
          '1) ALWAYS use "table" blocks (with headers, rows, alignments, and empty "" cells where blank) for ANY tabular data such as payslips (bulletins de paie), invoices, financial grids, cumuls, schedules, or multi-column lists—NEVER flatten table rows into plain paragraphs. ' +
          '2) ALWAYS use "columns" blocks (leftLines + rightLines + rightBoxed) whenever content sits side-by-side (e.g. company header left & document title right, or employee metadata left & bordered recipient box right). ' +
          '3) Use "callout" blocks (text + rightText) for highlighted total bars like "NET A PAYER" or "TOTAL TTC". ' +
          '4) Use "divider" blocks for horizontal lines and preserve exact text alignment (left/center/right) for headers and footers. ' +
          '5) Transcribe 100% of visible text and numbers verbatim in the original language without summarizing or skipping anything. Return strictly valid JSON matching the schema.',
        input: [
          contentBlock,
          {
            type: 'text',
            text: 'Convert this document to layout-faithful Word blocks, preserving every table with aligned columns, every 2-column header/metadata split, callout totals, dividers, and all text verbatim.',
          },
        ],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CONVERT_TO_DOCX_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error:
            locale === 'fr'
              ? 'Impossible de lire le texte de ce fichier.'
              : 'Could not extract text from this file.',
        });
        return;
      }

      res.json({ document: JSON.parse(rawJson) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/convert/docx-to-text', async (req, res) => {
    try {
      const { base64Data, locale } = req.body ?? {};
      const cleanBase64 = typeof base64Data === 'string' ? base64Data.trim() : '';
      if (!cleanBase64 || cleanBase64.length > 15_000_000) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Veuillez importer un fichier Word (.docx) valide (max 10 Mo).'
              : 'Please upload a valid Word (.docx) file (max 10 MB).',
        });
        return;
      }

      const extractedText = extractDocxText(cleanBase64);
      if (!extractedText) {
        res.status(400).json({
          error:
            locale === 'fr'
              ? 'Impossible de lire ce fichier Word (.docx). Vérifiez qu’il n’est pas protégé par mot de passe.'
              : 'Could not read text from this Word (.docx) file. Make sure it is not password-protected.',
        });
        return;
      }

      res.json({ text: extractedText });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Safe remote file import ("Import by URL") with SSRF protection & 10 MB size cap
  app.post('/api/convert/fetch-url', async (req, res) => {
    try {
      const { url: rawUrl, locale } = req.body ?? {};
      const isFr = locale === 'fr';
      const check = validateSafeRemoteUrl(typeof rawUrl === 'string' ? rawUrl : '');
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
      let response: Response;
      try {
        response = await fetch(check.url.toString(), {
          signal: controller.signal,
          redirect: 'follow',
          headers: { 'User-Agent': 'SWEETO-DOCs-Importer/1.0' },
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        res.status(400).json({
          error: isFr
            ? `Impossible de télécharger ce lien (HTTP ${response.status}).`
            : `Could not fetch file from URL (HTTP ${response.status}).`,
        });
        return;
      }

      // Re-validate final redirected URL against SSRF
      if (response.url) {
        const finalCheck = validateSafeRemoteUrl(response.url);
        if (!finalCheck.ok) {
          res.status(400).json({ error: finalCheck.error });
          return;
        }
      }

      const maxBytes = 10 * 1024 * 1024;
      const contentLength = Number(response.headers.get('content-length') || 0);
      if (contentLength > maxBytes) {
        res.status(413).json({
          error: isFr
            ? 'Le fichier distant dépasse la limite de 10 Mo.'
            : 'Remote file exceeds the 10 MB size limit.',
        });
        return;
      }

      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > maxBytes) {
        res.status(400).json({
          error: isFr
            ? 'Fichier vide ou supérieur à 10 Mo.'
            : 'File is empty or exceeds 10 MB.',
        });
        return;
      }

      const buf = Buffer.from(arrayBuffer);
      const base64Data = buf.toString('base64');
      const headerMime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const pathPart = decodeURIComponent(check.url.pathname.split('/').pop() || '');
      const inferredName = pathPart && /\.[a-z0-9]{2,5}$/i.test(pathPart) ? pathPart : '';
      const resolvedMime =
        headerMime === DOCX_MIME || inferredName.toLowerCase().endsWith('.docx')
          ? DOCX_MIME
          : resolveServerMimeType(headerMime, inferredName || undefined, base64Data);

      const allowedMimes = new Set([
        'application/pdf',
        DOCX_MIME,
        'image/jpeg',
        'image/png',
        'image/webp',
      ]);
      if (!allowedMimes.has(resolvedMime)) {
        res.status(400).json({
          error: isFr
            ? 'Le lien doit pointer directement vers un PDF, Word (.docx) ou image (JPG/PNG/WebP).'
            : 'URL must point directly to a PDF, Word (.docx), or image (JPG/PNG/WebP) file.',
        });
        return;
      }

      const ext =
        resolvedMime === 'application/pdf'
          ? '.pdf'
          : resolvedMime === DOCX_MIME
          ? '.docx'
          : resolvedMime === 'image/png'
          ? '.png'
          : resolvedMime === 'image/webp'
          ? '.webp'
          : '.jpg';
      const safeFileName = (inferredName || `imported-document${ext}`).replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '_');

      res.json({
        fileName: safeFileName,
        mimeType: resolvedMime,
        sizeBytes: buf.byteLength,
        base64Data,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Optional native vector PDF -> DOCX engine (CloudConvert API v2 or external pdf2docx worker)
  // Gracefully returns { available: false } when no external key/worker is configured so browser
  // Exact-Coordinate DOCX conversion activates seamlessly with zero errors.
  app.post('/api/convert/vector-pdf-to-docx', async (req, res) => {
    try {
      const cloudConvertKey = cleanEnvValue(process.env.CLOUDCONVERT_API_KEY);
      const workerUrl = cleanEnvValue(process.env.PDF2DOCX_WORKER_URL);

      if (!cloudConvertKey && !workerUrl) {
        res.json({ available: false, engine: 'browser-exact' });
        return;
      }

      const { base64Data, fileName } = req.body ?? {};
      const cleanBase64 = typeof base64Data === 'string' ? base64Data.trim() : '';
      if (!cleanBase64 || cleanBase64.length > 15_000_000) {
        res.status(400).json({ error: 'Invalid PDF payload (max 10 MB).' });
        return;
      }
      const safeName =
        (typeof fileName === 'string' && fileName.trim() ? fileName.trim() : 'document.pdf').replace(
          /[^a-zA-Z0-9À-ÿ._ -]/g,
          '_'
        );

      if (workerUrl) {
        const wRes = await fetch(`${workerUrl.replace(/\/+$/, '')}/pdf-to-docx`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: cleanBase64, fileName: safeName }),
        });
        if (!wRes.ok) {
          res.json({ available: false, engine: 'browser-exact' });
          return;
        }
        const data = (await wRes.json()) as { base64Data?: string; sizeBytes?: number };
        if (data.base64Data) {
          res.json({
            available: true,
            engine: 'pdf2docx-worker',
            fileName: safeName.replace(/\.pdf$/i, '') + '.docx',
            sizeBytes: data.sizeBytes || Buffer.from(data.base64Data, 'base64').byteLength,
            base64Data: data.base64Data,
          });
          return;
        }
      }

      if (cloudConvertKey) {
        const jobRes = await fetch('https://sync.api.cloudconvert.com/v2/jobs', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cloudConvertKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tasks: {
              'import-pdf': {
                operation: 'import/base64',
                file: cleanBase64,
                filename: safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`,
              },
              'convert-docx': {
                operation: 'convert',
                input: 'import-pdf',
                input_format: 'pdf',
                output_format: 'docx',
              },
              'export-docx': {
                operation: 'export/url',
                input: 'convert-docx',
              },
            },
          }),
        });

        if (!jobRes.ok) {
          res.json({ available: false, engine: 'browser-exact' });
          return;
        }
        const jobJson = (await jobRes.json()) as {
          data?: {
            tasks?: Array<{
              name?: string;
              status?: string;
              result?: { files?: Array<{ url?: string; filename?: string; size?: number }> };
            }>;
          };
        };
        const exportTask = jobJson.data?.tasks?.find((t) => t.name === 'export-docx');
        const outFile = exportTask?.result?.files?.[0];
        if (outFile?.url) {
          const dlRes = await fetch(outFile.url);
          if (dlRes.ok) {
            const outBuf = Buffer.from(await dlRes.arrayBuffer());
            res.json({
              available: true,
              engine: 'cloudconvert',
              fileName: outFile.filename || safeName.replace(/\.pdf$/i, '') + '.docx',
              sizeBytes: outBuf.byteLength,
              base64Data: outBuf.toString('base64'),
            });
            return;
          }
        }
      }

      res.json({ available: false, engine: 'browser-exact' });
    } catch {
      res.json({ available: false, engine: 'browser-exact' });
    }
  });

  // =========================================================================
  // CAREER SUITE ROUTES: Career Test, Live Job & Remote Search, Interview Prep
  // =========================================================================
  const CAREER_TEST_SCHEMA = {
    type: 'object',
    properties: {
      archetypeTitle: { type: 'string' },
      archetypeSummary: { type: 'string' },
      workStyleTraits: { type: 'array', items: { type: 'string' } },
      recommendedRoles: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            matchPercent: { type: 'integer' },
            whyItFits: { type: 'string' },
            salaryRange: { type: 'string' },
            keySkills: { type: 'array', items: { type: 'string' } },
            nextStep: { type: 'string' },
          },
          required: ['title', 'matchPercent', 'whyItFits', 'salaryRange', 'keySkills', 'nextStep'],
        },
      },
    },
    required: ['archetypeTitle', 'archetypeSummary', 'workStyleTraits', 'recommendedRoles'],
  };

  app.post('/api/ai/career-test', async (req, res) => {
    try {
      const { answers, currentRole, locale } = req.body ?? {};
      const isFr = locale === 'fr';
      const safeAnswers: { question: string; answer: string }[] = Array.isArray(answers)
        ? answers
            .slice(0, 12)
            .map((a: unknown) => {
              const obj = a && typeof a === 'object' ? (a as Record<string, unknown>) : {};
              return {
                question: String(obj.question ?? '').slice(0, 220).trim(),
                answer: String(obj.answer ?? '').slice(0, 260).trim(),
              };
            })
            .filter((item) => item.question && item.answer)
        : [];

      if (safeAnswers.length < 3) {
        res.status(400).json({
          error: isFr
            ? 'Répondez à au moins 3 questions pour obtenir votre profil carrière.'
            : 'Please answer at least 3 questions to generate your career profile.',
        });
        return;
      }

      const safeRole = typeof currentRole === 'string' ? currentRole.slice(0, 120).trim() : '';
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_PRIMARY_MODEL,
        system_instruction:
          `You are an experienced career strategist. Analyze the user's career test answers and return a practical, realistic career profile with 4 tailored job roles (matchPercent between 76 and 98), concise fit explanations, typical salary range, 4 concrete skills per role, and 1 immediate next step. Respond in ${isFr ? 'French' : 'English'} with strictly valid JSON matching the schema.`,
        input: JSON.stringify({
          currentBackground: safeRole || 'Not specified',
          answers: safeAnswers,
        }),
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CAREER_TEST_SCHEMA,
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({
          error: isFr ? 'Analyse indisponible pour le moment.' : 'Could not generate career report.',
        });
        return;
      }
      res.json({ report: JSON.parse(raw) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const safeHttpUrl = (rawUrl: unknown): string => {
    if (typeof rawUrl !== 'string') return '';
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return '';
    }
    return '';
  };

  app.post('/api/ai/job-search', async (req, res) => {
    try {
      const { query, location, remoteOnly, experienceLevel, locale } = req.body ?? {};
      const isFr = locale === 'fr';
      const safeQuery = typeof query === 'string' ? query.slice(0, 140).trim() : '';
      const safeLocation = typeof location === 'string' ? location.slice(0, 100).trim() : '';
      const safeLevel = typeof experienceLevel === 'string' ? experienceLevel.slice(0, 40).trim() : '';
      const isRemote = Boolean(remoteOnly);

      if (!safeQuery) {
        res.status(400).json({
          error: isFr
            ? 'Indiquez un métier ou un mot-clé (ex. Développeur Web, Comptable).'
            : 'Please enter a job title or keyword (e.g. Product Designer, Accountant).',
        });
        return;
      }

      const searchPrompt = [
        `Search the live web for real current ${isRemote ? 'REMOTE ' : ''}job openings and active hiring listings for: "${safeQuery}"`,
        safeLocation ? `Location / Region: ${safeLocation}` : isRemote ? 'Region: Worldwide / Remote' : '',
        safeLevel ? `Experience level: ${safeLevel}` : '',
        `Respond in ${isFr ? 'French' : 'English'}.`,
        `Return ONLY a valid JSON object (wrapped in \`\`\`json ... \`\`\`) with this shape:`,
        `{ "summary": "1-sentence market overview", "jobs": [ { "title": "Role title", "company": "Company name", "location": "City, Country or Remote (Region)", "workType": "Remote | Hybrid | On-site", "salary": "Salary range if listed or Market rate", "snippet": "1-2 sentence summary of the real opening", "applyUrl": "direct verified https URL from search results if found, otherwise empty string", "tags": ["skill1", "skill2", "skill3"] } ] }`,
        `Provide 6 real, distinct opportunities grounded in live search results. Never invent fake URLs.`,
      ]
        .filter(Boolean)
        .join('\n');

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_PRIMARY_MODEL,
        input: searchPrompt,
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const sourcesMap = new Map<string, { url: string; title: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  const clean = safeHttpUrl(ann.url);
                  if (clean && !sourcesMap.has(clean)) {
                    sourcesMap.set(clean, {
                      url: clean,
                      title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : clean,
                    });
                  }
                }
              }
            }
          }
        }
      }

      const sources = Array.from(sourcesMap.values()).slice(0, 12);
      const rawText = interaction.output_text?.trim() || '';
      let parsed: { summary?: string; jobs?: unknown[] } = {};
      const fenceMatch = rawText.match(/```json\s*([\s\S]*?)```/i) || rawText.match(/\{[\s\S]*\}/);
      if (fenceMatch) {
        try {
          parsed = JSON.parse(fenceMatch[1] ?? fenceMatch[0]);
        } catch {
          parsed = {};
        }
      }

      const rawJobs = Array.isArray(parsed.jobs) ? parsed.jobs : [];
      const jobs = rawJobs
        .slice(0, 8)
        .map((item, idx) => {
          const j = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          const directUrl = safeHttpUrl(j.applyUrl);
          const fallbackSourceUrl = sources[idx]?.url || sources[0]?.url || '';
          return {
            id: `job_${Date.now().toString(36)}_${idx}`,
            title: String(j.title || safeQuery).slice(0, 120),
            company: String(j.company || (isFr ? 'Entreprise qui recrute' : 'Hiring Company')).slice(0, 100),
            location: String(j.location || (isRemote ? 'Remote' : safeLocation || 'Global')).slice(0, 100),
            workType: isRemote ? 'Remote' : String(j.workType || 'On-site').slice(0, 40),
            salary: String(j.salary || '').slice(0, 80),
            snippet: String(j.snippet || '').slice(0, 320),
            applyUrl: directUrl || fallbackSourceUrl,
            tags: Array.isArray(j.tags)
              ? j.tags.slice(0, 4).map((t) => String(t).slice(0, 36)).filter(Boolean)
              : [],
          };
        })
        .filter((j) => Boolean(j.title));

      res.json({
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : isFr
            ? `Offres trouvées pour « ${safeQuery} ».`
            : `Live opportunities found for "${safeQuery}".`,
        jobs,
        sources,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const INTERVIEW_QUESTIONS_SCHEMA = {
    type: 'object',
    properties: {
      roleSummary: { type: 'string' },
      questions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            category: { type: 'string' },
            difficulty: { type: 'string' },
            question: { type: 'string' },
            whyTheyAsk: { type: 'string' },
            keyPoints: { type: 'array', items: { type: 'string' } },
            sampleOutline: { type: 'string' },
          },
          required: ['id', 'category', 'difficulty', 'question', 'whyTheyAsk', 'keyPoints', 'sampleOutline'],
        },
      },
    },
    required: ['roleSummary', 'questions'],
  };

  const INTERVIEW_EVAL_SCHEMA = {
    type: 'object',
    properties: {
      score: { type: 'integer' },
      verdict: { type: 'string' },
      strengths: { type: 'array', items: { type: 'string' } },
      improvements: { type: 'array', items: { type: 'string' } },
      strongerAnswer: { type: 'string' },
    },
    required: ['score', 'verdict', 'strengths', 'improvements', 'strongerAnswer'],
  };

  app.post('/api/ai/interview-prep', async (req, res) => {
    try {
      const { mode, role, company, interviewType, question, answer, cvContext, locale } = req.body ?? {};
      const isFr = locale === 'fr';
      const safeRole = typeof role === 'string' ? role.slice(0, 120).trim() : '';
      const safeCompany = typeof company === 'string' ? company.slice(0, 100).trim() : '';
      const safeType = typeof interviewType === 'string' ? interviewType.slice(0, 40).trim() : 'behavioral';
      const safeContext = typeof cvContext === 'string' ? cvContext.slice(0, 800).trim() : '';

      const ai = getGeminiClient();

      if (mode === 'evaluate') {
        const safeQuestion = typeof question === 'string' ? question.slice(0, 400).trim() : '';
        const safeAnswer = typeof answer === 'string' ? answer.slice(0, 2500).trim() : '';
        if (!safeQuestion || safeAnswer.length < 15) {
          res.status(400).json({
            error: isFr
              ? 'Rédigez une réponse un peu plus complète (au moins 15 caractères) pour obtenir un retour.'
              : 'Write a slightly longer practice answer (at least 15 characters) for coaching feedback.',
          });
          return;
        }

        const interaction = await ai.interactions.create({
          model: GEMINI_PRIMARY_MODEL,
          system_instruction:
            `You are a senior hiring manager and interview coach. Evaluate the candidate's practice answer honestly and constructively. Give an integer score from 1 to 10, a concise 1-line verdict, 2-3 specific strengths, 2-3 actionable improvements, and a polished, natural strongerAnswer using the STAR method where appropriate. Respond in ${isFr ? 'French' : 'English'} as strictly valid JSON matching the schema.`,
          input: JSON.stringify({
            targetRole: safeRole || 'General Role',
            company: safeCompany || undefined,
            question: safeQuestion,
            candidateAnswer: safeAnswer,
          }),
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: INTERVIEW_EVAL_SCHEMA,
          },
          store: false,
        });

        const raw = interaction.output_text?.trim();
        if (!raw) {
          res.status(502).json({ error: isFr ? 'Évaluation indisponible.' : 'Could not evaluate answer.' });
          return;
        }
        res.json({ evaluation: JSON.parse(raw) });
        return;
      }

      if (!safeRole) {
        res.status(400).json({
          error: isFr
            ? 'Indiquez le poste visé pour préparer vos questions d’entretien.'
            : 'Please enter the target job title to generate interview questions.',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: GEMINI_PRIMARY_MODEL,
        system_instruction:
          `You are a senior hiring manager. Generate 6 realistic, high-value ${safeType} interview questions tailored to the target role${safeCompany ? ` at ${safeCompany}` : ''}. For each question include a short category, difficulty (Easy/Medium/Hard or Facile/Moyen/Difficile), why recruiters ask it, 3 concrete keyPoints to cover, and a concise 2-3 sentence sampleOutline. Respond in ${isFr ? 'French' : 'English'} with strictly valid JSON matching the schema.`,
        input: JSON.stringify({
          role: safeRole,
          company: safeCompany || undefined,
          interviewType: safeType,
          candidateBackground: safeContext || undefined,
        }),
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INTERVIEW_QUESTIONS_SCHEMA,
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({
          error: isFr ? 'Impossible de générer les questions.' : 'Could not generate interview questions.',
        });
        return;
      }
      res.json({ prep: JSON.parse(raw) });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // AI Document Studio & Smart Letter Creator (Generate complete docs, Visa/Official kits, Copilot edit/translate/formalize)
  const DOC_STUDIO_RESULT_SCHEMA = {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      applyChanges: { type: 'boolean' },
      title: { type: 'string' },
      blocks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['heading', 'subheading', 'paragraph', 'bullet', 'divider'] },
            text: { type: 'string' },
            bold: { type: 'boolean' },
            italic: { type: 'boolean' },
            align: { type: 'string', enum: ['left', 'center', 'right'] },
          },
          required: ['type', 'text'],
        },
      },
      checklist: {
        type: 'array',
        items: { type: 'string' },
      },
    },
    required: ['reply', 'applyChanges', 'title', 'blocks'],
  };

  const SMART_LETTER_RESULT_SCHEMA = {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      subject: { type: 'string' },
      greeting: { type: 'string' },
      body: { type: 'string' },
      closing: { type: 'string' },
    },
    required: ['reply', 'subject', 'greeting', 'body', 'closing'],
  };

  app.post('/api/ai/document-studio', async (req, res) => {
    try {
      const {
        mode,
        locale,
        docCategory,
        instruction,
        facts,
        currentTitle,
        currentBlocks,
        mimeType: rawMimeType,
        base64Data,
        fileName,
        // Smart letter fields
        templateType,
        action,
        sender,
        recipient,
        city,
        date,
        subject,
        details,
        currentBody,
      } = req.body ?? {};

      const isFr = locale === 'fr';
      const ai = getGeminiClient();

      if (mode === 'smart-letter') {
        const safeAction = typeof action === 'string' ? action.slice(0, 40) : 'polish';
        const safeTemplate = typeof templateType === 'string' ? templateType.slice(0, 100) : 'Official Letter';
        const safeDetails = typeof details === 'string' ? details.slice(0, 2500).trim() : '';
        const safeBody = typeof currentBody === 'string' ? currentBody.slice(0, 4000).trim() : '';

        if (!safeDetails && !safeBody) {
          res.status(400).json({
            error: isFr
              ? 'Ajoutez quelques détails ou un brouillon pour que l’IA rédige ou améliore la lettre.'
              : 'Please add a few details or draft text so AI can write or polish the letter.',
          });
          return;
        }

        const targetLang =
          safeAction === 'translate-en'
            ? 'English'
            : safeAction === 'translate-fr'
            ? 'French'
            : isFr
            ? 'French'
            : 'English';

        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction: `You are an expert bilingual (French & English) administrative, HR, legal-correspondence, and visa-letter writer. Draft or polish genuine, polite, embassy/HR-ready formal letters. Never invent false passport numbers, fake financial figures, or forge government stamps/seals — use clear placeholders like [Numéro de passeport] only when a needed detail was not provided. Write the response in ${targetLang} as strictly valid JSON matching the schema. Use clean paragraph breaks (\\n\\n) in body.`,
          input: JSON.stringify({
            action: safeAction,
            letterTemplate: safeTemplate,
            sender,
            recipient,
            city,
            date,
            subject,
            userKeyDetails: safeDetails,
            existingDraft: safeBody,
          }),
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: SMART_LETTER_RESULT_SCHEMA,
          },
          store: false,
        });

        const raw = interaction.output_text?.trim();
        if (!raw) {
          res.status(502).json({
            error: isFr ? 'L’IA n’a pas pu rédiger cette lettre.' : 'AI could not draft this letter.',
          });
          return;
        }
        res.json({ letter: JSON.parse(raw) });
        return;
      }

      const safeInstruction = typeof instruction === 'string' ? instruction.slice(0, 2500).trim() : '';
      const safeFacts = typeof facts === 'string' ? facts.slice(0, 3500).trim() : '';
      const safeCategory = typeof docCategory === 'string' ? docCategory.slice(0, 80).trim() : 'general';
      const safeTitle = typeof currentTitle === 'string' ? currentTitle.slice(0, 180).trim() : '';
      const safeBlocks = Array.isArray(currentBlocks)
        ? currentBlocks.slice(0, 80).map((b: Record<string, unknown>) => ({
            type: typeof b?.type === 'string' ? b.type : 'paragraph',
            text: typeof b?.text === 'string' ? b.text.slice(0, 1500) : '',
            bold: Boolean(b?.bold),
            italic: Boolean(b?.italic),
            align: typeof b?.align === 'string' ? b.align : 'left',
          }))
        : [];

      if (!safeInstruction && !safeFacts && !base64Data) {
        res.status(400).json({
          error: isFr
            ? 'Décrivez ce que vous souhaitez créer ou modifier.'
            : 'Please describe what you would like to create or edit.',
        });
        return;
      }

      const hasAttachment = typeof base64Data === 'string' && base64Data.length > 20;
      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = [];

      if (hasAttachment) {
        const mimeType = resolveServerMimeType(
          typeof rawMimeType === 'string' ? rawMimeType : '',
          typeof fileName === 'string' ? fileName : undefined,
          base64Data
        );
        if (mimeType.startsWith('image/') || mimeType === 'application/pdf') {
          inputBlocks.push(buildMultimodalContent(mimeType, base64Data));
        }
      }

      const isGenerateMode = mode === 'generate';
      const systemInstruction = isGenerateMode
        ? `You are SWEETO DOCs AI Document Studio — a senior administrative, visa-application, business, and legal-formatting specialist. Given the document category ("${safeCategory}"), user-provided facts, and any optional reference image/PDF, generate a COMPLETE, polished, print-ready structured document in ${isFr ? 'French' : 'English'} (unless the user explicitly requested another language).
Rules:
- Use structured blocks: 'heading', 'subheading', 'paragraph', 'bullet', 'divider'.
- Include realistic formal headers (sender info, date/city, recipient/embassy/authority, subject line, clear body sections, supporting documents list if relevant, and signature block).
- Never fabricate fake official numbers or forge government stamps/seals/IDs; if a specific personal fact is missing, use a clean bracketed placeholder like [Date de naissance] or [Passport Number] and list those missing items in "checklist".
- Set applyChanges=true and provide a helpful 1-2 sentence "reply" summarizing what was generated.
Return strictly valid JSON matching the schema.`
        : `You are SWEETO DOCs AI Copilot sitting beside a live document editor. The user may either:
(A) Ask you to MODIFY, REWRITE, TRANSLATE, FORMALIZE, FILL BLANKS, SHORTEN, EXPAND, or REFORMAT the current document -> set applyChanges=true and return the COMPLETE updated "title" and "blocks".
(B) Ask a QUESTION or ask for REVIEW / ADVICE (e.g. "what documents do I need for a Schengen visa?", "is anything missing?") without changing the document -> set applyChanges=false, answer clearly in "reply", include actionable items in "checklist", and echo back the current title/blocks unchanged.
- Never forge government stamps, official seals, or counterfeit IDs.
- Respond in ${isFr ? 'French' : 'English'} unless the user asks to translate or writes in another language.
Return strictly valid JSON matching the schema.`;

      inputBlocks.push({
        type: 'text',
        text: JSON.stringify({
          mode: isGenerateMode ? 'generate' : 'edit',
          documentCategory: safeCategory,
          userInstruction: safeInstruction || undefined,
          providedFactsAndDetails: safeFacts || undefined,
          currentDocument: {
            title: safeTitle,
            blocks: safeBlocks,
          },
        }),
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: inputBlocks,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DOC_STUDIO_RESULT_SCHEMA,
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({
          error: isFr
            ? 'Impossible de générer la réponse IA.'
            : 'Could not generate AI document response.',
        });
        return;
      }

      const result = JSON.parse(raw);
      res.json({ result });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  return app;
}

async function startServer() {
  await ensurePersistenceReady();
  const app = createApiApp();

  const httpServer = http.createServer(app);

  if (!isProd) {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SWEETO DOCs server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
