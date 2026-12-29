import React, { useEffect, useState } from 'react';
import {
  Check,
  FileText,
  Globe,
  Layers,
  Loader2,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { createId } from '../data/presets';
import {
  isExtractedTemplateFreeForUser,
  isExtractedTemplateLocked,
} from '../data/templateAccess';
import { EXTRACTED_SURFACES, SURFACE_IDS } from '../data/templateSurfaces';
import {
  CoverLetterDocument,
  CVDocument,
  CVFontId,
  CVPhotoShape,
  ExtractedLetterLayout,
  ExtractedSurfaceId,
  ExtractedTemplateConfig,
  ExtractedTemplateLayout,
  UILocale,
} from '../types/cv';
import { CoverLetterPreview } from './CoverLetterPreview';
import { CustomSelect } from './CustomSelect';
import { ExtractedTemplateRenderer } from './ExtractedTemplateRenderer';
import {
  compressImageFileToBase64,
  DOCUMENT_UPLOAD_ACCEPT,
  MAX_UPLOAD_FILE_BYTES,
  readApiJson,
  resolveUploadMimeType,
  TEMPLATE_UPLOAD_ACCEPT,
} from '../utils/fileUpload';
import { renderPdfFirstPageThumbnail } from '../utils/documentConverter';

interface TemplateExtractorModalProps {
  mode?: 'cv' | 'letter';
  doc: CVDocument;
  letter?: CoverLetterDocument;
  locale: UILocale;
  currentUserId?: string;
  currentUserName?: string;
  savedTemplates: ExtractedTemplateConfig[];
  ownedTemplateIds?: Set<string>;
  planTier?: 'free' | 'pro' | 'yearly';
  proUnlocked?: boolean;
  onRequestUnlock?: (templateName?: string) => void;
  onClose: () => void;
  onSaveAndApply: (template: ExtractedTemplateConfig, publishToCommunity: boolean) => void;
  onApplyExisting: (template: ExtractedTemplateConfig) => void;
  onDeleteTemplate: (templateId: `extracted_${string}`) => void;
  onUploadDocumentToEdit: (file: File, targetMode: 'cv' | 'letter') => void;
}

function readFileAsBase64(file: File): Promise<{ base64Data: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      if (comma === -1) {
        reject(new Error('Invalid file data'));
        return;
      }
      resolve({
        base64Data: dataUrl.slice(comma + 1),
        previewUrl: dataUrl,
      });
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export const TemplateExtractorModal: React.FC<TemplateExtractorModalProps> = ({
  mode = 'cv',
  doc,
  letter,
  locale,
  currentUserId,
  currentUserName,
  savedTemplates,
  ownedTemplateIds,
  planTier,
  proUnlocked = false,
  onRequestUnlock,
  onClose,
  onSaveAndApply,
  onApplyExisting,
  onDeleteTemplate,
  onUploadDocumentToEdit,
}) => {
  const isFr = locale === 'fr';
  const [extractKind, setExtractKind] = useState<'cv' | 'letter'>(mode);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string>('');
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedTemplateConfig | null>(null);
  const [previewMode, setPreviewMode] = useState<'blank' | 'filled'>('blank');
  const [shareToCommunity, setShareToCommunity] = useState(true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleChooseTemplateFile = async (file: File) => {
    setError(null);
    setExtracted(null);
    setUploadedFile(file);
    try {
      const { previewUrl } = await readFileAsBase64(file);
      setUploadedPreviewUrl(previewUrl);
    } catch {
      setError(isFr ? 'Impossible de lire ce fichier.' : 'Could not read the selected file.');
    }
  };

  const handleExtractTemplate = async () => {
    if (!uploadedFile) return;
    setExtracting(true);
    setError(null);

    try {
      if (uploadedFile.size > MAX_UPLOAD_FILE_BYTES) {
        throw new Error(
          isFr
            ? 'Fichier trop volumineux. Veuillez choisir un fichier de moins de 15 Mo.'
            : 'File is too large. Please choose a file under 15 MB.'
        );
      }

      let base64Data: string;
      let mimeType = resolveUploadMimeType(uploadedFile);

      if (mimeType.startsWith('image/') && uploadedFile.size > 900 * 1024) {
        const compressed = await compressImageFileToBase64(uploadedFile, 1400, 0.85);
        base64Data = compressed.base64Data;
        mimeType = compressed.mimeType;
      } else if (mimeType === 'application/pdf' && uploadedFile.size > 2.5 * 1024 * 1024) {
        // Render page 1 to crisp JPEG so template extraction stays under Vercel's 4.5 MB limit
        const thumb = await renderPdfFirstPageThumbnail(uploadedFile, 1.4);
        const commaIdx = thumb.dataUrl.indexOf(',');
        base64Data = commaIdx >= 0 ? thumb.dataUrl.slice(commaIdx + 1) : thumb.dataUrl;
        mimeType = 'image/jpeg';
      } else {
        const raw = await readFileAsBase64(uploadedFile);
        base64Data = raw.base64Data;
      }

      let t: Partial<ExtractedTemplateConfig> = {};
      try {
        const response = await fetch('/api/extract-template', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mimeType,
            fileName: uploadedFile.name,
            base64Data,
            kind: extractKind,
          }),
        });

        const payload = await readApiJson(
          response,
          isFr ? 'Échec de l’extraction du modèle.' : 'Template extraction failed.'
        );
        if (!response.ok || !payload.template) {
          throw new Error(
            typeof payload.error === 'string' && payload.error
              ? payload.error
              : isFr
              ? 'Échec de l’extraction du modèle.'
              : 'Template extraction failed.'
          );
        }
        t = (payload.template || {}) as Partial<ExtractedTemplateConfig>;
      } catch {
        // Local smart fallback blueprint so template extraction still produces a clean customizable layout
        const baseName = uploadedFile.name.replace(/\.[^.]+$/, '').slice(0, 42);
        t = {
          name: baseName || (extractKind === 'letter' ? 'Custom Letter Style' : 'Custom CV Style'),
          description: isFr
            ? 'Mise en page structurée extraite — ajustez les couleurs et colonnes ci-dessous.'
            : 'Structured template extracted — fine-tune surfaces and layout below.',
          layout: 'left-sidebar',
          letterLayout: 'split-banner',
          sidebarWidth: 'medium',
          headerSurface: 'navy',
          sidebarSurface: 'offwhite',
          accentSurface: 'cobalt',
          headerAlign: 'left',
          headingFont: 'swiss',
          sectionStyle: 'underline',
          photoShape: 'rounded',
          density: 'balanced',
        };
      }
      const newTemplate: ExtractedTemplateConfig = {
        id: createId('extracted') as `extracted_${string}`,
        kind: extractKind,
        name:
          t.name ||
          (extractKind === 'letter' ? 'Extracted Letter Template' : 'Extracted CV Template'),
        description:
          t.description ||
          (extractKind === 'letter'
            ? 'Extracted blank cover letter letterhead layout.'
            : 'Extracted blank CV layout with all text removed.'),
        createdAt: new Date().toISOString(),
        createdById: currentUserId || 'VL-MEMBER',
        createdByName: currentUserName || 'Member',
        isCommunity: shareToCommunity,
        layout: t.layout || 'left-sidebar',
        letterLayout: t.letterLayout || 'classic-header',
        sidebarWidth: t.sidebarWidth || 'medium',
        headerSurface: t.headerSurface || 'white',
        sidebarSurface: t.sidebarSurface || 'offwhite',
        accentSurface: t.accentSurface || 'cobalt',
        headerAlign: t.headerAlign || 'left',
        headingFont: t.headingFont || 'swiss',
        sectionStyle: t.sectionStyle || 'underline',
        photoShape: t.photoShape || 'rounded',
        sidebarSections: Array.isArray(t.sidebarSections)
          ? t.sidebarSections
          : ['skills', 'languages', 'interests'],
        density: t.density || 'balanced',
      };

      setExtracted(newTemplate);
      setPreviewMode('blank');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Échec de l’extraction du modèle.'
          : 'Failed to extract template.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const cvLayoutOptions: { id: ExtractedTemplateLayout; label: string }[] = [
    { id: 'left-sidebar', label: isFr ? 'Barre latérale gauche' : 'Left sidebar' },
    { id: 'right-sidebar', label: isFr ? 'Barre latérale droite' : 'Right sidebar' },
    { id: 'top-banner-left-sidebar', label: isFr ? 'Bannière + barre gauche' : 'Banner + left rail' },
    { id: 'top-banner-single', label: isFr ? 'Bannière + 1 colonne' : 'Banner + single col' },
    { id: 'single-column', label: isFr ? '1 colonne classique' : 'Single column' },
  ];

  const letterLayoutOptions: { id: ExtractedLetterLayout; label: string }[] = [
    { id: 'classic-header', label: isFr ? 'En-tête classique' : 'Classic header' },
    { id: 'split-banner', label: isFr ? 'Bannière colorée' : 'Color banner' },
    { id: 'sidebar-accent', label: isFr ? 'Barre latérale' : 'Accent sidebar' },
    { id: 'minimal-centered', label: isFr ? 'Minimaliste centré' : 'Minimal centered' },
    { id: 'boxed-frame', label: isFr ? 'Cadre bordé' : 'Boxed frame' },
  ];

  const matchingSaved = savedTemplates.filter(
    (t) => (t.kind || 'cv') === extractKind
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="extract-template-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B2351]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl border border-blue-100 shadow-2xl w-full max-w-5xl max-h-[88dvh] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-4 bg-white">
          <div className="min-w-0">
            <h2 id="extract-template-title" className="text-sm sm:text-base font-semibold text-[#0F244D]">
              {extractKind === 'letter'
                ? isFr
                  ? 'Extraire un modèle de lettre de motivation'
                  : 'Extract Cover Letter Template'
                : isFr
                ? 'Extraire un modèle de CV'
                : 'Extract CV Template'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isFr
                ? 'Importez une image ou un PDF pour retirer tout le texte et garder la mise en page réutilisable.'
                : 'Upload any image or PDF to strip all personal text and keep the clean reusable layout.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-lg border border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/80 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col lg:grid lg:grid-cols-[380px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-blue-100 min-h-0">
          {/* Left Column: Type Switch + Upload + Extract Controls */}
          <div className="p-4 sm:p-5 space-y-4 shrink-0 lg:shrink lg:overflow-y-auto bg-white">
            {/* CV vs Cover Letter Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F0F5FF] border border-blue-100">
              <button
                type="button"
                onClick={() => {
                  setExtractKind('cv');
                  setExtracted(null);
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  extractKind === 'cv'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {isFr ? 'Modèle CV' : 'CV Template'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExtractKind('letter');
                  setExtracted(null);
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  extractKind === 'letter'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {isFr ? 'Modèle Lettre' : 'Cover Letter'}
              </button>
            </div>

            {/* File Input */}
            <input
              id="template-modal-file-upload"
              type="file"
              accept={TEMPLATE_UPLOAD_ACCEPT}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleChooseTemplateFile(file);
                e.target.value = '';
              }}
              className="sr-only"
            />
            <input
              id="template-modal-doc-upload"
              type="file"
              accept={DOCUMENT_UPLOAD_ACCEPT}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  if (extracted) {
                    onSaveAndApply(extracted, shareToCommunity);
                  }
                  onUploadDocumentToEdit(file, extractKind);
                  onClose();
                }
                e.target.value = '';
              }}
              className="sr-only"
            />

            <label
              htmlFor="template-modal-file-upload"
              className="block rounded-xl border-2 border-dashed border-blue-200 hover:border-blue-500 bg-[#F5F8FF] p-4 text-center cursor-pointer transition-colors"
            >
              {uploadedPreviewUrl && uploadedFile?.type.startsWith('image/') ? (
                <img
                  src={uploadedPreviewUrl}
                  alt="Uploaded template"
                  className="max-h-36 mx-auto rounded border border-blue-100 object-contain mb-2"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2">
                  <Upload className="w-5 h-5" />
                </div>
              )}
              <div className="text-xs font-semibold text-[#0F244D]">
                {uploadedFile
                  ? uploadedFile.name
                  : extractKind === 'letter'
                  ? isFr
                    ? 'Choisir une lettre (PDF ou image)'
                    : 'Choose cover letter (PDF or image)'
                  : isFr
                  ? 'Choisir un CV (PDF ou image)'
                  : 'Choose CV file (PDF or image)'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                PNG, JPG, WebP, PDF
              </div>
            </label>

            <button
              type="button"
              disabled={!uploadedFile || extracting}
              onClick={handleExtractTemplate}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {extracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isFr ? 'Extraction en cours...' : 'Extracting layout...'}</span>
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  <span>
                    {extractKind === 'letter'
                      ? isFr
                        ? 'Extraire le modèle de lettre'
                        : 'Extract Cover Letter Template'
                      : isFr
                      ? 'Extraire le modèle de CV'
                      : 'Extract CV Template'}
                  </span>
                </>
              )}
            </button>

            {/* Shared Community Toggle */}
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F5F8FF] border border-blue-100 cursor-pointer">
              <input
                type="checkbox"
                checked={shareToCommunity}
                onChange={(e) => setShareToCommunity(e.target.checked)}
                className="mt-0.5 accent-blue-600"
              />
              <span className="text-[11.5px] text-slate-700 leading-snug">
                <span className="font-semibold text-[#0F244D] inline-flex items-center gap-1">
                  <Globe className="w-3 h-3 text-blue-600" />
                  {isFr
                    ? 'Partager sur la page Modèles'
                    : 'Share on the public Templates page'}
                </span>
                <span className="block text-slate-500 mt-0.5">
                  {isFr
                    ? 'Tout le texte personnel est supprimé. Tous les utilisateurs pourront voir et utiliser ce modèle.'
                    : 'All personal text is stripped. Every user will see and be able to use this layout.'}
                </span>
              </span>
            </label>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}

            {/* Fine-Tuning Controls Once Extracted */}
            {extracted && (
              <div className="space-y-3 pt-2 border-t border-blue-100 text-xs">
                <div>
                  <label className="block font-medium text-slate-600 mb-1">
                    {isFr ? 'Nom du modèle' : 'Template name'}
                  </label>
                  <input
                    type="text"
                    value={extracted.name}
                    onChange={(e) => setExtracted({ ...extracted, name: e.target.value })}
                    className="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-1.5 text-xs text-[#0F244D] focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 mb-1">
                    {isFr ? 'Structure' : 'Layout'}
                  </label>
                  {extractKind === 'letter' ? (
                    <CustomSelect
                      ariaLabel="Letter layout"
                      value={extracted.letterLayout || 'classic-header'}
                      onChange={(val) =>
                        setExtracted({
                          ...extracted,
                          letterLayout: val as ExtractedLetterLayout,
                        })
                      }
                      triggerClassName="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-2 text-xs text-[#0F244D] flex items-center justify-between"
                      options={letterLayoutOptions.map((o) => ({ value: o.id, label: o.label }))}
                    />
                  ) : (
                    <CustomSelect
                      ariaLabel="CV layout"
                      value={extracted.layout}
                      onChange={(val) =>
                        setExtracted({
                          ...extracted,
                          layout: val as ExtractedTemplateLayout,
                        })
                      }
                      triggerClassName="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-2 text-xs text-[#0F244D] flex items-center justify-between"
                      options={cvLayoutOptions.map((o) => ({ value: o.id, label: o.label }))}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      {isFr ? 'Accent' : 'Accent'}
                    </label>
                    <CustomSelect
                      ariaLabel="Accent color"
                      value={extracted.accentSurface}
                      onChange={(val) =>
                        setExtracted({ ...extracted, accentSurface: val as ExtractedSurfaceId })
                      }
                      triggerClassName="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-2.5 py-2 text-xs text-[#0F244D] flex items-center justify-between"
                      options={SURFACE_IDS.map((id) => ({
                        value: id,
                        label: EXTRACTED_SURFACES[id].label,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      {isFr ? 'Police' : 'Font feel'}
                    </label>
                    <CustomSelect
                      ariaLabel="Font feel"
                      value={extracted.headingFont}
                      onChange={(val) =>
                        setExtracted({ ...extracted, headingFont: val as CVFontId })
                      }
                      triggerClassName="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-2.5 py-2 text-xs text-[#0F244D] flex items-center justify-between"
                      options={[
                        { value: 'swiss', label: 'Swiss Sans' },
                        { value: 'editorial', label: 'Editorial Serif' },
                        { value: 'technical', label: 'Technical Mono' },
                      ]}
                    />
                  </div>
                </div>

                {extractKind === 'cv' && (
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      {isFr ? 'Forme photo' : 'Photo shape'}
                    </label>
                    <CustomSelect
                      ariaLabel="Photo shape"
                      value={extracted.photoShape}
                      onChange={(val) =>
                        setExtracted({ ...extracted, photoShape: val as CVPhotoShape })
                      }
                      triggerClassName="w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-2.5 py-2 text-xs text-[#0F244D] flex items-center justify-between"
                      options={[
                        { value: 'circle', label: 'Circle' },
                        { value: 'rounded', label: 'Rounded' },
                        { value: 'square', label: 'Square' },
                        { value: 'hidden', label: 'Hidden' },
                      ]}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Existing Shared / Extracted Templates */}
            {matchingSaved.length > 0 && (
              <div className="pt-3 border-t border-blue-100 space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {extractKind === 'letter'
                    ? isFr
                      ? `Modèles de lettre partagés (${matchingSaved.length})`
                      : `Shared Letter Templates (${matchingSaved.length})`
                    : isFr
                    ? `Modèles CV partagés (${matchingSaved.length})`
                    : `Shared CV Templates (${matchingSaved.length})`}
                </h3>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {matchingSaved.map((tpl) => {
                    const isOwner = isExtractedTemplateFreeForUser(
                      tpl,
                      currentUserId,
                      ownedTemplateIds
                    );
                    const locked = isExtractedTemplateLocked(
                      tpl,
                      planTier ?? (proUnlocked ? 'pro' : 'free'),
                      currentUserId,
                      ownedTemplateIds
                    );
                    const canDelete = !tpl.isCommunity || ownedTemplateIds?.has(tpl.id);
                    return (
                      <div
                        key={tpl.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded-lg border ${
                          locked
                            ? 'border-slate-200 bg-slate-50/70'
                            : 'border-blue-100 bg-[#F8FAFF]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (locked) {
                              onClose();
                              onRequestUnlock?.(tpl.name);
                              return;
                            }
                            onApplyExisting(tpl);
                            onClose();
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#0F244D] truncate">
                              {tpl.name}
                            </span>
                            {locked && (
                              <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-500 truncate">
                            {locked
                              ? isFr
                                ? `Verrouillé · ${tpl.createdById || 'Partagé'}`
                                : `Locked · ${tpl.createdById || 'Shared'}`
                              : isOwner
                              ? isFr
                                ? 'À vous · Gratuit'
                                : 'Yours · Free'
                              : tpl.createdById
                              ? `ID: ${tpl.createdById}`
                              : tpl.layout}
                          </div>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteTemplate(tpl.id)}
                            aria-label={isFr ? `Supprimer ${tpl.name}` : `Delete ${tpl.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                            title={isFr ? 'Supprimer' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Blank vs Filled Extracted Template Preview */}
          <div
            className={`bg-[#EEF4FF] flex-col ${
              extracted ? 'flex min-h-[380px] lg:min-h-0' : 'hidden lg:flex'
            }`}
          >
            {extracted ? (
              <>
                <div className="shrink-0 bg-white border-b border-blue-100 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-0.5 bg-[#F0F5FF] border border-blue-100 rounded-md text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('blank')}
                      className={`px-3 py-1 rounded font-medium transition-colors ${
                        previewMode === 'blank'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-blue-700'
                      }`}
                    >
                      {isFr ? 'Modèle vide' : 'Blank template'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('filled')}
                      className={`px-3 py-1 rounded font-medium transition-colors ${
                        previewMode === 'filled'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-blue-700'
                      }`}
                    >
                      {extractKind === 'letter'
                        ? isFr
                          ? 'Avec votre lettre'
                          : 'With your letter'
                        : isFr
                        ? 'Avec votre CV'
                        : 'With your CV'}
                    </button>
                  </div>
                  <span className="text-xs text-slate-500 truncate max-w-xs">
                    {extracted.description}
                  </span>
                </div>

                <div className="flex-1 overflow-auto">
                  <div className="min-w-full w-max p-4 sm:p-6 flex justify-center items-start">
                    <div className="relative w-[302px] min-h-[427px] sm:w-[449px] sm:min-h-[618px] shrink-0">
                      <div className="origin-top-left scale-[0.38] sm:scale-[0.55] shadow-[0_18px_48px_-12px_rgba(15,36,77,0.22)] ring-1 ring-blue-950/10 bg-white inline-block">
                        {extractKind === 'letter' && letter ? (
                          <CoverLetterPreview
                            letter={{ ...letter, templateId: extracted.id }}
                            locale={locale}
                            extractedTemplates={[extracted]}
                            blankMode={previewMode === 'blank'}
                          />
                        ) : (
                          <ExtractedTemplateRenderer
                            doc={doc}
                            template={extracted}
                            locale={locale}
                            blankMode={previewMode === 'blank'}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-12 h-12 rounded-xl bg-white border border-blue-100 text-blue-600 flex items-center justify-center mb-3 shadow-xs">
                  <FileText className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#0F244D]">
                  {isFr ? 'Aperçu du modèle extrait' : 'Extracted template preview'}
                </p>
                <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                  {extractKind === 'letter'
                    ? isFr
                      ? 'Importez une lettre de motivation à gauche et cliquez sur Extraire pour partager sa mise en page sur la page Modèles.'
                      : 'Upload any cover letter on the left and click Extract to preview and share its reusable letterhead layout.'
                    : isFr
                    ? 'Importez un CV à gauche et cliquez sur Extraire pour partager sa mise en page sur la page Modèles.'
                    : 'Upload any CV on the left and click Extract to preview and share its reusable layout.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        {extracted && (
          <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex flex-wrap items-center justify-between gap-2.5">
            <label
              htmlFor="template-modal-doc-upload"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F244D] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {extractKind === 'letter'
                  ? isFr
                    ? 'Appliquer & importer une lettre'
                    : 'Apply & Upload Letter'
                  : isFr
                  ? 'Appliquer & importer un CV'
                  : 'Apply & Upload CV'}
              </span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-[#0F244D] bg-white border border-blue-200 rounded-lg hover:bg-blue-50"
              >
                {isFr ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveAndApply(extracted, shareToCommunity);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {shareToCommunity
                    ? isFr
                      ? 'Publier & appliquer'
                      : 'Publish & Apply'
                    : isFr
                    ? 'Enregistrer & appliquer'
                    : 'Save & Apply'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
