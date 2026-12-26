import {
  CoreSectionKey,
  OptionalSectionKey,
  PersonalOptionalFieldKey,
  UILocale,
} from '../types/cv';

export interface StudioStrings {
  untitledCv: string;
  saved: string;
  importExistingCv: string;
  extractTemplate: string;
  importLinkedin: string;
  personalInfo: string;
  photo: string;
  changePhoto: string;
  removePhoto: string;
  firstName: string;
  lastName: string;
  desiredJobTitle: string;
  makeCvTitle: string;
  emailAddress: string;
  phoneNumber: string;
  address: string;
  postalCode: string;
  city: string;
  customField: string;
  customFieldLabel: string;
  customFieldValue: string;
  customSection: string;
  preview: string;
  backToEditor: string;
  downloadPdf: string;
  myDocuments: string;
  newDocument: string;
  templates: string;
  design: string;
  exportJson: string;
  exportMarkdown: string;
  duplicate: string;
  delete: string;
  confirm: string;
  cancel: string;
  renameSection: string;
  moveUp: string;
  moveDown: string;
  removeSection: string;
  addEntry: string;
  currentlyHere: string;
  present: string;
  optionalPersonalFields: Record<PersonalOptionalFieldKey, string>;
  coreSections: Record<CoreSectionKey, string>;
  optionalSections: Record<OptionalSectionKey, string>;
  linkedinModalTitle: string;
  linkedinModalDesc: string;
  linkedinPlaceholder: string;
  applyImport: string;
  signatureCity: string;
  signatureDate: string;
  signatureTyped: string;
  signatureClear: string;
  footerPlaceholder: string;
  addBullet: string;
  searchDocuments: string;
  navHome: string;
  navLibrary: string;
  myLibrary: string;
  navCvs: string;
  navLetters: string;
  navJobs: string;
  navApplications: string;
  jobOffers: string;
  coverLetters: string;
  untitledLetter: string;
  createNewCv: string;
  createNewLetter: string;
  applications: string;
  addApplication: string;
  recipient: string;
  letterContent: string;
  selectCv: string;
  selectApplication: string;
  download: string;
  signatureDraw: string;
  signatureType: string;
  signatureUpload: string;
  signatureConfirm: string;
  profileDefaults: string;
  helpGuide: string;
}

export const LOCALE_MANUAL_OVERRIDE_KEY = 'vellum_locale_manual_v1';

/**
 * Detects the user's preferred device language from the browser.
 * Returns 'fr' if any preferred device language starts with 'fr', otherwise 'en'.
 */
export function detectDeviceLocale(): UILocale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || ''];
  for (const tag of candidates) {
    if (typeof tag === 'string' && tag.trim().toLowerCase().startsWith('fr')) {
      return 'fr';
    }
    if (typeof tag === 'string' && tag.trim().toLowerCase().startsWith('en')) {
      return 'en';
    }
  }
  return 'en';
}

export function isLocaleManuallySet(): boolean {
  try {
    return localStorage.getItem(LOCALE_MANUAL_OVERRIDE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLocaleManuallySet(manual: boolean): void {
  try {
    if (manual) {
      localStorage.setItem(LOCALE_MANUAL_OVERRIDE_KEY, 'true');
    } else {
      localStorage.removeItem(LOCALE_MANUAL_OVERRIDE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const AUTH_ERROR_FR: Record<string, string> = {
  'Not signed in.': 'Vous n’êtes pas connecté.',
  'Request origin not allowed.': 'Origine de la requête non autorisée.',
  'Please enter your first and last name.': 'Veuillez saisir votre prénom et votre nom.',
  'Please enter a valid email address.': 'Veuillez saisir une adresse e-mail valide.',
  'Please fill in all required profile fields.':
    'Veuillez remplir tous les champs obligatoires du profil.',
  'Password must be between 8 and 128 characters.':
    'Le mot de passe doit contenir entre 8 et 128 caractères.',
  'An account with this email already exists.': 'Un compte existe déjà avec cet e-mail.',
  'Could not create your account. Please try again.':
    'Impossible de créer votre compte. Veuillez réessayer.',
  'Invalid email or password.': 'E-mail ou mot de passe incorrect.',
  'Could not sign in right now. Please try again.':
    'Connexion impossible pour le moment. Veuillez réessayer.',
  'Could not sign out right now.': 'Déconnexion impossible pour le moment.',
};

export function localizeAuthError(raw: string, locale: UILocale): string {
  if (locale !== 'fr') return raw;
  return AUTH_ERROR_FR[raw] || raw;
}

export const STRINGS: Record<UILocale, StudioStrings> = {
  en: {
  untitledCv: 'Untitled CV',
  saved: 'Saved',
  importExistingCv: 'Upload CV to edit',
  extractTemplate: 'Upload & extract template',
  importLinkedin: 'Import LinkedIn',
  personalInfo: 'Personal information',
    photo: 'Photo',
    changePhoto: 'Change',
    removePhoto: 'Remove',
    firstName: 'First name',
    lastName: 'Last name',
    desiredJobTitle: 'Desired job title',
    makeCvTitle: 'Use as CV title',
    emailAddress: 'Email address',
    phoneNumber: 'Phone number',
    address: 'Address',
    postalCode: 'Postal code',
    city: 'City',
    customField: 'Custom field',
    customFieldLabel: 'Label',
    customFieldValue: 'Value',
    customSection: 'Custom section',
    preview: 'Preview',
    backToEditor: 'Back to Editor',
    downloadPdf: 'Export PDF',
    myDocuments: 'My CV Documents',
    newDocument: 'New CV',
    templates: 'Templates',
    design: 'Design & Style',
    exportJson: 'Export JSON',
    exportMarkdown: 'Export Markdown',
    duplicate: 'Duplicate',
    delete: 'Delete',
    confirm: 'Confirm',
    cancel: 'Cancel',
    renameSection: 'Rename section',
    moveUp: 'Move up',
    moveDown: 'Move down',
    removeSection: 'Remove section',
    addEntry: 'Add entry',
    currentlyHere: 'Present',
    present: 'Present',
    optionalPersonalFields: {
      dateOfBirth: 'Date of birth',
      placeOfBirth: 'Place of birth',
      drivingLicense: 'Driving license',
      licenseNumber: 'License / Reg. No.',
      securityClearance: 'Security clearance',
      workAuthorization: 'Work authorization',
      availability: 'Availability / Notice',
      gender: 'Gender',
      nationality: 'Nationality',
      maritalStatus: 'Marital status',
      website: 'Website',
      linkedin: 'LinkedIn',
    },
    coreSections: {
      summary: 'Profile',
      education: 'Education',
      experience: 'Work experience',
      skills: 'Skills',
      languages: 'Languages',
      interests: 'Interests',
    },
    optionalSections: {
      courses: 'Courses',
      internships: 'Internships',
      extracurricular: 'Extracurricular activities',
      references: 'References',
      qualities: 'Qualities',
      certifications: 'Certificates',
      achievements: 'Achievements',
      signature: 'Signature',
      footer: 'Footer',
    },
    linkedinModalTitle: 'Import from LinkedIn profile',
    linkedinModalDesc:
      'Paste your LinkedIn profile URL or copy-paste your LinkedIn headline, About section, and experience text below to populate your CV automatically.',
    linkedinPlaceholder:
      'linkedin.com/in/your-name\n\nSenior Product Designer\nStockholm, Sweden\n\nAbout:\nProduct designer with 8+ years of experience...',
    applyImport: 'Import into CV',
    signatureCity: 'City',
    signatureDate: 'Date',
    signatureTyped: 'Typed signature',
    signatureClear: 'Clear',
    footerPlaceholder: 'e.g. References available upon request · Portfolio at yoursite.com',
    addBullet: 'Add highlight',
    searchDocuments: 'Search CV documents...',
    navHome: 'Home',
    navLibrary: 'Library',
    myLibrary: 'My Library',
    navCvs: 'CV',
    navLetters: 'Letters',
    navJobs: 'Jobs',
    navApplications: 'Applications',
    jobOffers: 'Job Offers',
    coverLetters: 'Cover Letters',
    untitledLetter: 'Untitled cover letter',
    createNewCv: 'Create new CV',
    createNewLetter: 'Create new cover letter',
    applications: 'Applications',
    addApplication: 'Add an application',
    recipient: 'Recipient',
    letterContent: 'Content',
    selectCv: 'Select a CV',
    selectApplication: 'Select an application',
    download: 'Download',
    signatureDraw: 'Draw',
    signatureType: 'Type',
    signatureUpload: 'Upload',
    signatureConfirm: 'Confirm',
    profileDefaults: 'Profile defaults',
    helpGuide: 'Quick guide',
  },
  fr: {
    untitledCv: 'CV sans titre',
    saved: 'Enregistré',
    importExistingCv: 'Importer un CV à modifier',
    extractTemplate: 'Extraire un modèle',
    importLinkedin: 'Importer LinkedIn',
    personalInfo: 'Informations personnelles',
    photo: 'Photo',
    changePhoto: 'Changer',
    removePhoto: 'Retirer',
    firstName: 'Prénom',
    lastName: 'Nom de famille',
    desiredJobTitle: 'Emploi recherché',
    makeCvTitle: 'En faire le titre du CV',
    emailAddress: 'Adresse e-mail',
    phoneNumber: 'Numéro de téléphone',
    address: 'Adresse',
    postalCode: 'Code postal',
    city: 'Ville',
    customField: 'Champ personnalisé',
    customFieldLabel: 'Intitulé',
    customFieldValue: 'Valeur',
    customSection: 'Rubrique personnalisée',
    preview: 'Aperçu',
    backToEditor: 'Retour à l’éditeur',
    downloadPdf: 'Télécharger PDF',
    myDocuments: 'Mes CV',
    newDocument: 'Nouveau CV',
    templates: 'Modèles',
    design: 'Mise en page',
    exportJson: 'Exporter JSON',
    exportMarkdown: 'Exporter Markdown',
    duplicate: 'Dupliquer',
    delete: 'Supprimer',
    confirm: 'Confirmer',
    cancel: 'Annuler',
    renameSection: 'Renommer la rubrique',
    moveUp: 'Monter',
    moveDown: 'Descendre',
    removeSection: 'Retirer la rubrique',
    addEntry: 'Ajouter un élément',
    currentlyHere: 'Poste actuel',
    present: 'Présent',
    optionalPersonalFields: {
      dateOfBirth: 'Date de naissance',
      placeOfBirth: 'Lieu de naissance',
      drivingLicense: 'Permis de conduire',
      licenseNumber: 'N° de licence / Ordre',
      securityClearance: 'Habilitation sécurité',
      workAuthorization: 'Autorisation de travail',
      availability: 'Disponibilité / Préavis',
      gender: 'Sexe',
      nationality: 'Nationalité',
      maritalStatus: 'État civil',
      website: 'Site internet',
      linkedin: 'LinkedIn',
    },
    coreSections: {
      summary: 'Profil',
      education: 'Formation',
      experience: 'Expérience professionnelle',
      skills: 'Compétences',
      languages: 'Langues',
      interests: "Centres d'intérêt",
    },
    optionalSections: {
      courses: 'Cours',
      internships: 'Stages',
      extracurricular: 'Activités extra-professionnelles',
      references: 'Références',
      qualities: 'Qualités',
      certifications: 'Certificats',
      achievements: 'Réalisations',
      signature: 'Signature',
      footer: 'Bas de page',
    },
    linkedinModalTitle: 'Importer mon profil LinkedIn',
    linkedinModalDesc:
      'Collez votre lien LinkedIn ou copiez-collez votre titre, votre résumé et vos expériences pour pré-remplir votre CV.',
    linkedinPlaceholder:
      'linkedin.com/in/votre-profil\n\nChef de Projet Digital\nParis, France\n\nInfos :\nPlus de 6 ans d’expérience...',
    applyImport: 'Importer dans le CV',
    signatureCity: 'Fait à (Ville)',
    signatureDate: 'Date',
    signatureTyped: 'Nom signé',
    signatureClear: 'Effacer',
    footerPlaceholder: 'ex. Références disponibles sur demande · Portfolio sur monsite.fr',
    addBullet: 'Ajouter un point',
    searchDocuments: 'Rechercher un CV...',
    navHome: 'Accueil',
    navLibrary: 'Bibliothèque',
    myLibrary: 'Ma bibliothèque',
    navCvs: 'CV',
    navLetters: 'Lettres',
    navJobs: 'Offres',
    navApplications: 'Candidatures',
    jobOffers: "Offres d'emploi",
    coverLetters: 'Lettres de motivation',
    untitledLetter: 'Lettre de motivation sans titre',
    createNewCv: 'Créer un nouveau CV',
    createNewLetter: 'Créer une nouvelle lettre de motivation',
    applications: 'Candidatures',
    addApplication: 'Ajouter une candidature',
    recipient: 'Destinataire',
    letterContent: 'Contenu',
    selectCv: 'Sélectionner un CV',
    selectApplication: 'Sélectionner une candidature',
    download: 'Télécharger',
    signatureDraw: 'Dessiner',
    signatureType: 'Taper',
    signatureUpload: 'Importer',
    signatureConfirm: 'Valider',
    profileDefaults: 'Profil par défaut',
    helpGuide: 'Guide rapide',
  },
};
