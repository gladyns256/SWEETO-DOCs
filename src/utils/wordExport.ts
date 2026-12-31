import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { getDefaultSectionLabel, getFullName } from '../data/presets';
import { CoverLetterDocument, CVDocument, UILocale } from '../types/cv';
import { slugifyFilename } from './cvExport';

const ACCENT_HEX = '1D4ED8';
const INK_HEX = '0F172A';
const MUTED_HEX = '475569';
const RULE_HEX = 'CBD5E1';

function triggerDocxDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sectionHeading(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 260, after: 100 },
    border: {
      bottom: {
        color: RULE_HEX,
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 21,
        color: ACCENT_HEX,
        font: 'Calibri',
      }),
    ],
  });
}

function bodyParagraph(text: string, spacingAfter = 100): Paragraph {
  return new Paragraph({
    spacing: { after: spacingAfter, line: 276 },
    children: [
      new TextRun({
        text,
        size: 21,
        color: INK_HEX,
        font: 'Calibri',
      }),
    ],
  });
}

export async function buildDocumentWordBlob(
  doc: CVDocument,
  locale: UILocale = 'en'
): Promise<{ blob: Blob; fileName: string }> {
  const p = doc.personal;
  const fullName = getFullName(doc) || doc.title || 'Curriculum Vitae';
  const children: Paragraph[] = [];

  // Header: Full Name
  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: fullName,
          bold: true,
          size: 40,
          color: INK_HEX,
          font: 'Calibri',
        }),
      ],
    })
  );

  // Role subtitle
  if (p.role.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: p.role.trim(),
            bold: true,
            size: 24,
            color: ACCENT_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Contact strip
  const addressLine = [
    p.address,
    [p.postalCode, p.city].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  const contacts = [
    addressLine,
    p.email,
    p.phone,
    p.enabledOptionalFields.includes('website') ? p.website : '',
    p.enabledOptionalFields.includes('linkedin') ? p.linkedin : '',
    ...p.customFields
      .filter((f) => f.value.trim())
      .map((f) => `${f.label ? `${f.label}: ` : ''}${f.value}`),
  ].filter(Boolean);

  if (contacts.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: contacts.join('  •  '),
            size: 19,
            color: MUTED_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Active CV sections in exact order
  for (const key of doc.activeSections) {
    const label = getDefaultSectionLabel(key, locale, doc);

    if (key === 'summary' && doc.summary.trim()) {
      children.push(sectionHeading(label));
      for (const para of doc.summary.trim().split(/\n\s*\n/)) {
        if (para.trim()) children.push(bodyParagraph(para.trim()));
      }
    } else if (
      (key === 'experience' || key === 'internships') &&
      doc[key].length > 0
    ) {
      children.push(sectionHeading(label));
      for (const item of doc[key]) {
        const range = [
          item.startDate,
          item.current ? (locale === 'fr' ? 'Présent' : 'Present') : item.endDate,
        ]
          .filter(Boolean)
          .join(' – ');

        children.push(
          new Paragraph({
            spacing: { before: 120, after: 40 },
            children: [
              new TextRun({
                text: item.role || (locale === 'fr' ? 'Poste' : 'Role'),
                bold: true,
                size: 22,
                color: INK_HEX,
                font: 'Calibri',
              }),
              ...(item.company
                ? [
                    new TextRun({
                      text: ` — ${item.company}`,
                      size: 22,
                      color: ACCENT_HEX,
                      font: 'Calibri',
                    }),
                  ]
                : []),
            ],
          })
        );

        const meta = [item.location, range].filter(Boolean).join('  |  ');
        if (meta) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: meta,
                  italics: true,
                  size: 19,
                  color: MUTED_HEX,
                  font: 'Calibri',
                }),
              ],
            })
          );
        }

        if (item.description.trim()) {
          children.push(bodyParagraph(item.description.trim(), 60));
        }

        for (const bullet of item.highlights.filter((b) => b.trim())) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 45, line: 260 },
              children: [
                new TextRun({
                  text: bullet.trim(),
                  size: 20,
                  color: INK_HEX,
                  font: 'Calibri',
                }),
              ],
            })
          );
        }
      }
    } else if (key === 'education' && doc.education.length > 0) {
      children.push(sectionHeading(label));
      for (const edu of doc.education) {
        const range = [
          edu.startDate,
          edu.current ? (locale === 'fr' ? 'En cours' : 'Ongoing') : edu.endDate,
        ]
          .filter(Boolean)
          .join(' – ');

        children.push(
          new Paragraph({
            spacing: { before: 100, after: 40 },
            children: [
              new TextRun({
                text: edu.degree || (locale === 'fr' ? 'Formation' : 'Degree'),
                bold: true,
                size: 22,
                color: INK_HEX,
                font: 'Calibri',
              }),
              ...(edu.institution
                ? [
                    new TextRun({
                      text: ` — ${edu.institution}`,
                      size: 22,
                      color: ACCENT_HEX,
                      font: 'Calibri',
                    }),
                  ]
                : []),
            ],
          })
        );

        const meta = [edu.location, range, edu.honors].filter(Boolean).join('  |  ');
        if (meta) {
          children.push(
            new Paragraph({
              spacing: { after: 50 },
              children: [
                new TextRun({
                  text: meta,
                  italics: true,
                  size: 19,
                  color: MUTED_HEX,
                  font: 'Calibri',
                }),
              ],
            })
          );
        }
        if (edu.notes.trim()) {
          children.push(bodyParagraph(edu.notes.trim(), 70));
        }
      }
    } else if (key === 'skills' && doc.skills.length > 0) {
      const valid = doc.skills.filter((sk) => sk.name.trim());
      if (valid.length > 0) {
        children.push(sectionHeading(label));
        children.push(
          bodyParagraph(
            valid
              .map((sk) => `${sk.name}${sk.level ? ` (${sk.level})` : ''}`)
              .join('  •  ')
          )
        );
      }
    } else if (key === 'languages' && doc.languages.length > 0) {
      const valid = doc.languages.filter((l) => l.name.trim());
      if (valid.length > 0) {
        children.push(sectionHeading(label));
        children.push(
          bodyParagraph(
            valid
              .map((l) => `${l.name}${l.level ? ` — ${l.level}` : ''}`)
              .join('  •  ')
          )
        );
      }
    } else if (key === 'interests' && doc.interests.length > 0) {
      children.push(sectionHeading(label));
      children.push(bodyParagraph(doc.interests.filter(Boolean).join('  •  ')));
    } else if (key === 'qualities' && doc.qualities.length > 0) {
      children.push(sectionHeading(label));
      children.push(bodyParagraph(doc.qualities.filter(Boolean).join('  •  ')));
    } else if (
      (key === 'courses' ||
        key === 'extracurricular' ||
        key === 'certifications' ||
        key === 'achievements') &&
      doc[key].length > 0
    ) {
      children.push(sectionHeading(label));
      for (const item of doc[key]) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({
                text: item.title,
                bold: true,
                size: 21,
                color: INK_HEX,
                font: 'Calibri',
              }),
              ...(item.date
                ? [
                    new TextRun({
                      text: `  (${item.date})`,
                      size: 19,
                      color: MUTED_HEX,
                      font: 'Calibri',
                    }),
                  ]
                : []),
            ],
          })
        );
        if (item.subtitle) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [
                new TextRun({
                  text: item.subtitle,
                  italics: true,
                  size: 19,
                  color: MUTED_HEX,
                  font: 'Calibri',
                }),
              ],
            })
          );
        }
        if (item.description) {
          children.push(bodyParagraph(item.description, 60));
        }
      }
    } else if (key === 'references' && doc.references.length > 0) {
      children.push(sectionHeading(label));
      for (const ref of doc.references) {
        const details = [ref.organization, ref.email, ref.phone]
          .filter(Boolean)
          .join('  •  ');
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: ref.name,
                bold: true,
                size: 21,
                color: INK_HEX,
                font: 'Calibri',
              }),
              ...(details
                ? [
                    new TextRun({
                      text: ` — ${details}`,
                      size: 20,
                      color: MUTED_HEX,
                      font: 'Calibri',
                    }),
                  ]
                : []),
            ],
          })
        );
      }
    } else if (key.startsWith('custom_')) {
      const sec = doc.customSections.find((c) => c.id === key);
      if (sec && sec.items.length > 0) {
        children.push(sectionHeading(sec.title || label));
        for (const item of sec.items) {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 30 },
              children: [
                new TextRun({
                  text: item.title,
                  bold: true,
                  size: 21,
                  color: INK_HEX,
                  font: 'Calibri',
                }),
                ...(item.date
                  ? [
                      new TextRun({
                        text: `  (${item.date})`,
                        size: 19,
                        color: MUTED_HEX,
                        font: 'Calibri',
                      }),
                    ]
                  : []),
              ],
            })
          );
          if (item.subtitle) {
            children.push(
              new Paragraph({
                spacing: { after: 30 },
                children: [
                  new TextRun({
                    text: item.subtitle,
                    italics: true,
                    size: 19,
                    color: MUTED_HEX,
                    font: 'Calibri',
                  }),
                ],
              })
            );
          }
          if (item.description) children.push(bodyParagraph(item.description, 60));
        }
      }
    } else if (key === 'signature') {
      const sigMeta = [doc.signature.city, doc.signature.date]
        .filter(Boolean)
        .join(', ');
      if (sigMeta || doc.signature.typedName) {
        children.push(
          new Paragraph({
            spacing: { before: 280, after: 40 },
            children: [
              new TextRun({
                text: sigMeta,
                size: 19,
                color: MUTED_HEX,
                font: 'Calibri',
              }),
            ],
          })
        );
        if (doc.signature.typedName) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: doc.signature.typedName,
                  bold: true,
                  italics: true,
                  size: 24,
                  color: INK_HEX,
                  font: 'Georgia',
                }),
              ],
            })
          );
        }
      }
    } else if (key === 'footer' && doc.footerText.trim()) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 280 },
          children: [
            new TextRun({
              text: doc.footerText.trim(),
              size: 18,
              color: MUTED_HEX,
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080,
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  return { blob, fileName: `${slugifyFilename(fullName)}.docx` };
}

export async function exportDocumentAsWord(
  doc: CVDocument,
  locale: UILocale = 'en'
): Promise<void> {
  const { blob, fileName } = await buildDocumentWordBlob(doc, locale);
  triggerDocxDownload(blob, fileName);
}

export async function buildLetterWordBlob(
  letter: CoverLetterDocument,
  locale: UILocale = 'en'
): Promise<{ blob: Blob; fileName: string }> {
  const fullName =
    `${letter.personal.firstName} ${letter.personal.lastName}`.trim() ||
    letter.title ||
    'Cover Letter';
  const children: Paragraph[] = [];

  // Sender Letterhead
  children.push(
    new Paragraph({
      spacing: { after: 50 },
      children: [
        new TextRun({
          text: fullName,
          bold: true,
          size: 36,
          color: INK_HEX,
          font: 'Calibri',
        }),
      ],
    })
  );

  if (letter.personal.role.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: letter.personal.role.trim(),
            bold: true,
            size: 22,
            color: ACCENT_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const senderLines = [
    letter.personal.address,
    [letter.personal.postalCode, letter.personal.city].filter(Boolean).join(' '),
    letter.personal.email,
    letter.personal.phone,
  ].filter(Boolean);

  if (senderLines.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 220 },
        border: {
          bottom: {
            color: RULE_HEX,
            space: 6,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: senderLines.join('  •  '),
            size: 19,
            color: MUTED_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Date & City
  const dateLine = [letter.city, letter.date].filter(Boolean).join(', ');
  if (dateLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 120, after: 180 },
        children: [
          new TextRun({
            text: dateLine,
            size: 20,
            color: MUTED_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Recipient block
  const recipientLines = [
    letter.recipient.contactName,
    letter.recipient.department,
    letter.recipient.company,
    letter.recipient.address,
    [letter.recipient.postalCode, letter.recipient.city].filter(Boolean).join(' '),
  ].filter(Boolean);

  if (recipientLines.length > 0) {
    recipientLines.forEach((line, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: idx === recipientLines.length - 1 ? 220 : 30 },
          children: [
            new TextRun({
              text: line,
              bold: idx === 0,
              size: 21,
              color: INK_HEX,
              font: 'Calibri',
            }),
          ],
        })
      );
    });
  }

  // Subject
  if (letter.subject.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          new TextRun({
            text:
              locale === 'fr'
                ? `Objet : ${letter.subject.trim()}`
                : letter.subject.trim(),
            bold: true,
            size: 23,
            color: ACCENT_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Greeting
  if (letter.greeting.trim()) {
    children.push(bodyParagraph(letter.greeting.trim(), 140));
  }

  // Body paragraphs
  const paragraphs = letter.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of paragraphs) {
    children.push(bodyParagraph(para, 150));
  }

  // Closing & Signature
  if (letter.closing.trim()) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 200 },
        children: [
          new TextRun({
            text: letter.closing.trim(),
            size: 21,
            color: INK_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const sigName = letter.signatureName || fullName;
  if (sigName) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: sigName,
            bold: true,
            size: 22,
            color: INK_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1200,
              right: 1200,
              bottom: 1200,
              left: 1200,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  return { blob, fileName: `${slugifyFilename(letter.title || fullName)}.docx` };
}

export async function exportLetterAsWord(
  letter: CoverLetterDocument,
  locale: UILocale = 'en'
): Promise<void> {
  const { blob, fileName } = await buildLetterWordBlob(letter, locale);
  triggerDocxDownload(blob, fileName);
}
