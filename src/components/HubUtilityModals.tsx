import React, { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  Layers,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ProfileDefaults, UILocale } from '../types/cv';

interface HelpModalProps {
  locale: UILocale;
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpModalProps> = ({ locale, onClose }) => {
  const isFr = locale === 'fr';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const tips = [
    {
      icon: FileText,
      title: isFr ? 'Importer un CV existant' : 'Upload an existing CV to edit',
      body: isFr
        ? 'Importez un PDF, une image ou une sauvegarde JSON pour remplir automatiquement toutes vos rubriques modifiables.'
        : 'Upload any PDF, image, or JSON backup to parse your experience, education, and skills directly into editable fields.',
    },
    {
      icon: Layers,
      title: isFr ? 'Extraire un modèle vierge' : 'Extract any CV template',
      body: isFr
        ? 'Chargez un modèle de CV et cliquez sur Extraire : tout le texte est retiré pour ne garder que la mise en page réutilisable.'
        : 'Upload any CV design and click Extract Template to strip all text and keep the clean reusable layout for your own details.',
    },
    {
      icon: SlidersHorizontal,
      title: isFr ? 'Personnalisation en direct' : 'Live preview customization',
      body: isFr
        ? 'Dans l’aperçu, utilisez la barre flottante en bas pour ajuster le modèle, la police, l’espacement, les colonnes, le fond et la couleur.'
        : 'Inside Preview, use the floating bottom bar to switch templates, adjust typography, spacing, columns, background patterns, and accent colors.',
    },
    {
      icon: Download,
      title: isFr ? 'Export PDF & Word (.docx)' : 'PDF & Word (.docx) export',
      body: isFr
        ? 'Cliquez sur Télécharger pour exporter votre CV ou lettre de motivation en PDF vectoriel net ou en document Word (.docx) modifiable.'
        : 'Click Download to save a crisp vector PDF or an editable Microsoft Word (.docx) file of your CV or cover letter.',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vellum-quick-guide-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B2351]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl border border-blue-100 shadow-2xl w-full max-w-lg max-h-[85dvh] flex flex-col overflow-hidden"
      >
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-3 bg-white">
          <h2 id="vellum-quick-guide-title" className="text-sm font-semibold text-[#0F244D]">
            {isFr ? 'Guide rapide SWEETO DOCs' : 'SWEETO DOCs Quick Guide'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-lg border border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/80 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tips.map((tip) => {
            const Icon = tip.icon;
            return (
              <div
                key={tip.title}
                className="p-3.5 rounded-lg border border-blue-100 bg-[#F5F8FF]/75 space-y-1.5"
              >
                <div className="w-7 h-7 rounded-md bg-blue-100/80 text-blue-700 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-semibold text-[#0F244D]">{tip.title}</h3>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">{tip.body}</p>
              </div>
            );
          })}
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            {isFr ? 'Compris' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProfileDefaultsModalProps {
  locale: UILocale;
  defaults: ProfileDefaults;
  onSave: (next: ProfileDefaults) => void;
  onClose: () => void;
}

const INPUT_CLASS =
  'w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-2 text-sm text-[#0F244D] placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15';

export const ProfileDefaultsModal: React.FC<ProfileDefaultsModalProps> = ({
  locale,
  defaults,
  onSave,
  onClose,
}) => {
  const isFr = locale === 'fr';
  const [form, setForm] = useState<ProfileDefaults>(defaults);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-defaults-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B2351]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl border border-blue-100 shadow-2xl w-full max-w-md max-h-[85dvh] flex flex-col overflow-hidden"
      >
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-3 bg-white">
          <div>
            <h2 id="profile-defaults-modal-title" className="text-sm font-semibold text-[#0F244D]">
              {isFr ? 'Profil par défaut' : 'Default profile details'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isFr
                ? 'Pré-remplit automatiquement vos nouveaux CV et lettres.'
                : 'Auto-fills new CVs and cover letters when created.'}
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

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center gap-3.5">
            <input
              id="defaults-photo-upload"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="sr-only"
            />
            <label
              htmlFor="defaults-photo-upload"
              className="w-16 h-16 rounded-lg bg-[#F5F8FF] border border-blue-200 overflow-hidden flex items-center justify-center cursor-pointer shrink-0 hover:border-blue-500"
            >
              {form.photoUrl ? (
                <img
                  src={form.photoUrl}
                  alt={isFr ? 'Portrait par défaut' : 'Default portrait'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Camera className="w-5 h-5 text-blue-500" />
              )}
            </label>
            <div className="flex-1 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-slate-600 mb-1">
                  {isFr ? 'Prénom' : 'First name'}
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 mb-1">
                  {isFr ? 'Nom' : 'Last name'}
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 mb-1">
              {isFr ? 'Poste recherché' : 'Target role'}
            </label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                {isFr ? 'Téléphone' : 'Phone'}
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 mb-1">
              {isFr ? 'Adresse' : 'Address'}
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                {isFr ? 'Code postal' : 'Postal code'}
              </label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                {isFr ? 'Ville' : 'City'}
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-blue-200 bg-white text-xs font-medium text-[#0F244D] hover:bg-blue-50 transition-colors"
          >
            {isFr ? 'Annuler' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(form);
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            {isFr ? 'Enregistrer' : 'Save defaults'}
          </button>
        </div>
      </div>
    </div>
  );
};

