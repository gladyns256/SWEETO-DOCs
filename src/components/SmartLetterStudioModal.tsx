import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  FilePenLine,
  FileText,
  Globe,
  Loader2,
  Mail,
  PenTool,
  Printer,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ProfileDefaults, UILocale } from '../types/cv';
import {
  createBlockId,
  EditableDocument,
  exportEditableDocToWord,
} from '../utils/documentEditor';
import { triggerBlobDownload } from '../utils/documentConverter';
import { shareRealFile } from '../utils/shareDocument';

type LetterCategory = 'all' | 'job' | 'admin' | 'housing' | 'business';

interface SmartLetterPreset {
  id: string;
  category: Exclude<LetterCategory, 'all'>;
  nameFr: string;
  nameEn: string;
  descFr: string;
  descEn: string;
  badgeFr?: string;
  badgeEn?: string;
  subjectFr: string;
  subjectEn: string;
  greetingFr: string;
  greetingEn: string;
  bodyFr: string;
  bodyEn: string;
  closingFr: string;
  closingEn: string;
  detailsHintFr: string;
  detailsHintEn: string;
}

const SMART_LETTER_PRESETS: SmartLetterPreset[] = [
  {
    id: 'visa-cover',
    category: 'admin',
    nameFr: 'Lettre de motivation Visa / Voyage',
    nameEn: 'Visa Cover Letter (Purpose of Travel)',
    descFr: 'Courrier formel pour ambassade (Schengen, France, UK, Canada, USA)',
    descEn: 'Embassy-ready cover letter for Schengen, France, UK, US, or Canada visa',
    badgeFr: 'Visa',
    badgeEn: 'Visa',
    subjectFr: 'Objet : Demande de visa de court séjour — Motif du voyage et garanties de retour',
    subjectEn: 'Subject: Short-Stay Visa Application — Purpose of Travel & Itinerary',
    greetingFr: 'Madame, Monsieur le Consul,',
    greetingEn: 'Dear Visa Officer,',
    bodyFr:
      'Je soussigné(e) [Votre nom complet], titulaire du passeport n° [Numéro de passeport], ai l’honneur de solliciter la délivrance d’un visa de court séjour afin de me rendre en [Pays de destination] du [Date de départ] au [Date de retour].\n\nCe séjour a pour objet [Tourisme / Visite familiale / Mission professionnelle / Conférence]. Durant mon séjour, je serai hébergé(e) à [Adresse d’hébergement ou hôtel] et l’ensemble de mes frais de voyage, d’hébergement et d’assurance seront pris en charge par [Mes propres ressources / Mon garant].\n\nEmployé(e) / résidant durablement en Côte d’Ivoire, je m’engage solennellement à respecter la durée de séjour autorisée et à regagner mon pays de résidence à l’issue de mon voyage. Vous trouverez ci-joint l’ensemble des pièces justificatives requises.',
    bodyEn:
      'I, [Your Full Name], holder of Passport No. [Passport Number], respectfully submit my application for a short-stay visa to visit [Destination Country] from [Departure Date] to [Return Date].\n\nThe purpose of my visit is [Tourism / Family Visit / Business Meetings / Conference]. During my stay, I will reside at [Hotel or Host Address], and all travel, accommodation, medical insurance, and daily expenses will be fully covered by [My Personal Savings / My Sponsor].\n\nWith strong professional and personal ties in my home country, I assure the Consulate that I will strictly comply with visa conditions and return as scheduled. Please find enclosed all supporting documents for your review.',
    closingFr: 'Je vous prie d’agréer, Madame, Monsieur le Consul, l’expression de ma très haute considération.',
    closingEn: 'Thank you for considering my application. Yours respectfully,',
    detailsHintFr: 'Ex : Destination Paris du 12 au 25 juillet, visite familiale chez ma sœur, salarié depuis 4 ans, billet et assurance déjà réservés...',
    detailsHintEn: 'E.g., Traveling to Paris July 12–25 for family visit, employed full-time for 4 years, hotel & travel insurance booked...',
  },
  {
    id: 'visa-invitation',
    category: 'admin',
    nameFr: 'Lettre d’invitation & Hébergement',
    nameEn: 'Visa Invitation & Hosting Letter',
    descFr: 'Inviter un proche ou partenaire et confirmer son hébergement',
    descEn: 'Invite a relative, friend, or guest and confirm accommodation',
    badgeFr: 'Visa',
    badgeEn: 'Visa',
    subjectFr: 'Objet : Lettre d’invitation et attestation d’hébergement pour demande de visa',
    subjectEn: 'Subject: Letter of Invitation and Accommodation Confirmation',
    greetingFr: 'Madame, Monsieur le Consul,',
    greetingEn: 'To the Consular Officer,',
    bodyFr:
      'Je soussigné(e) [Nom de l’hôte], résidant au [Adresse complète de l’hôte], déclare inviter [Nom complet de l’invité(e)], né(e) le [Date de naissance] et titulaire du passeport n° [Numéro de passeport], à séjourner à mon domicile du [Date d’arrivée] au [Date de départ].\n\nCe séjour s’inscrit dans le cadre de [Visite familiale / Événement familial / Visite amicale]. Je confirme mettre à sa disposition un logement décent à mon adresse durant toute la durée de son séjour et veiller à son retour à l’expiration de son visa.',
    bodyEn:
      'I, [Host Full Name], residing at [Host Full Address], hereby invite [Guest Full Name], born on [Date of Birth] and holder of Passport No. [Passport Number], to visit and stay at my residence from [Arrival Date] to [Departure Date].\n\nThe purpose of the visit is [Family Visit / Family Event / Friendly Visit]. I confirm that adequate accommodation will be provided at my address for the entire duration of the stay, and I will ensure timely departure before the visa expires.',
    closingFr: 'Je reste à votre entière disposition pour tout renseignement complémentaire et vous prie d’agréer mes salutations distinguées.',
    closingEn: 'Please feel free to contact me should you require any further details. Yours sincerely,',
    detailsHintFr: 'Ex : Nom de l’invité, lien familial, dates exactes, adresse du logement...',
    detailsHintEn: 'E.g., Guest name, relationship, exact dates, accommodation address...',
  },
  {
    id: 'visa-sponsorship',
    category: 'admin',
    nameFr: 'Prise en charge financière',
    nameEn: 'Financial Sponsorship Letter',
    descFr: 'Attester la prise en charge des frais de voyage ou d’études',
    descEn: 'Confirm financial responsibility for travel, visa, or study costs',
    badgeFr: 'Visa / Études',
    badgeEn: 'Visa / Study',
    subjectFr: 'Objet : Engagement de prise en charge financière',
    subjectEn: 'Subject: Letter of Financial Sponsorship',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'To Whom It May Concern,',
    bodyFr:
      'Je soussigné(e) [Nom du garant], exerçant la profession de [Profession] à [Ville], déclare par la présente prendre intégralement en charge les frais de voyage, d’hébergement, de subsistance, d’assurance maladie et, le cas échéant, de scolarité de [Nom du bénéficiaire], mon/ma [Lien de parenté], durant son séjour en [Pays] du [Date de début] au [Date de fin].\n\nVous trouverez en annexe mes justificatifs de revenus et relevés bancaires attestant de ma capacité financière à honorer cet engagement.',
    bodyEn:
      'I, [Sponsor Full Name], employed as [Occupation] in [City], hereby confirm that I will assume full financial responsibility for all travel, accommodation, living, health insurance, and tuition expenses (if applicable) for [Beneficiary Full Name], my [Relationship], during their stay in [Country] from [Start Date] to [End Date].\n\nEnclosed please find my proof of income and recent bank statements demonstrating sufficient funds to cover these expenses.',
    closingFr: 'Fait pour servir et valoir ce que de droit. Veuillez agréer mes salutations distinguées.',
    closingEn: 'Please do not hesitate to contact me for verification. Sincerely,',
    detailsHintFr: 'Ex : Qui vous parrainez, lien familial, montant/budget couvert, pays et dates...',
    detailsHintEn: 'E.g., Beneficiary name, relationship, expenses covered, destination & dates...',
  },
  {
    id: 'demande-stage',
    category: 'job',
    nameFr: 'Demande de stage',
    nameEn: 'Internship Application',
    descFr: 'Stage académique, PFE ou stage de perfectionnement',
    descEn: 'Academic, graduation, or professional internship request',
    subjectFr: 'Objet : Demande de stage en [Domaine / Service]',
    subjectEn: 'Subject: Application for [Department / Field] Internship',
    greetingFr: 'Madame, Monsieur le Directeur des Ressources Humaines,',
    greetingEn: 'Dear Hiring Manager,',
    bodyFr:
      'Actuellement étudiant(e) en [Niveau et filière] à [Établissement], je souhaite effectuer un stage pratique d’une durée de [Durée, ex. 3 mois] à compter du [Date souhaitée] au sein de votre entreprise.\n\nParticulièrement intéressé(e) par les activités de [Nom de l’entreprise], ce stage représente pour moi l’opportunité idéale de mettre en pratique mes connaissances en [Compétences clés] tout en contribuant activement aux projets de votre équipe.\n\nSérieux(se), motivé(e) et désireux(se) d’apprendre, je me tiens à votre disposition pour un entretien à votre convenance.',
    bodyEn:
      'Currently pursuing [Degree / Program] at [University / School], I am writing to apply for a [Duration, e.g., 3-month] internship starting [Start Date] with [Company Name].\n\nI strongly admire your organization’s work in [Industry / Field], and I am eager to apply my skills in [Key Skills] while supporting your team’s daily projects and goals.\n\nI would welcome the opportunity to discuss my application in an interview at your convenience.',
    closingFr: 'Dans l’attente d’une réponse favorable, je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.',
    closingEn: 'Thank you for your time and consideration. Sincerely,',
    detailsHintFr: 'Ex : Étudiant en Licence 3 Informatique, stage de 3 mois dès mai, compétences React/Python...',
    detailsHintEn: 'E.g., Final-year Computer Science student, 3-month internship from May, strong Excel & analytics...',
  },
  {
    id: 'demission',
    category: 'job',
    nameFr: 'Lettre de démission',
    nameEn: 'Resignation Letter',
    descFr: 'Démission professionnelle avec respect du préavis',
    descEn: 'Polite formal resignation with notice period',
    subjectFr: 'Objet : Notification de démission',
    subjectEn: 'Subject: Formal Notice of Resignation',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'Dear [Manager Name],',
    bodyFr:
      'Par la présente, je vous informe de ma décision de démissionner du poste de [Votre poste] que j’occupe au sein de [Nom de l’entreprise] depuis le [Date d’embauche].\n\nConformément aux dispositions de mon contrat de travail, j’effectuerai mon préavis de [Durée du préavis], qui prendra fin le [Dernier jour de travail]. Je veillerai à assurer une passation complète et ordonnée de mes dossiers avant mon départ.\n\nJe vous remercie sincèrement pour la confiance et l’expérience professionnelle acquises au sein de votre équipe.',
    bodyEn:
      'Please accept this letter as formal notification of my resignation from my position as [Your Position] at [Company Name]. My final working day will be [Last Working Day], in accordance with my [Notice Period] notice period.\n\nI am committed to ensuring a smooth handover of all ongoing responsibilities before my departure. Thank you for the support and opportunities I have enjoyed during my time with the team.',
    closingFr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations respectueuses.',
    closingEn: 'Wishing the company continued success. Sincerely,',
    detailsHintFr: 'Ex : Poste de comptable depuis 2023, préavis d’un mois, dernier jour le 31 mai...',
    detailsHintEn: 'E.g., Accountant since 2023, 1 month notice, last day May 31...',
  },
  {
    id: 'attestation-travail',
    category: 'job',
    nameFr: 'Attestation de travail / NOC',
    nameEn: 'Employment Certificate / Employer NOC',
    descFr: 'Demander ou rédiger une attestation d’emploi ou autorisation de voyage',
    descEn: 'Employment verification or No Objection Certificate for visa/bank',
    subjectFr: 'Objet : Demande d’attestation de travail / Autorisation d’absence',
    subjectEn: 'Subject: Request for Employment Verification / No Objection Certificate',
    greetingFr: 'Madame, Monsieur le Responsable des Ressources Humaines,',
    greetingEn: 'Dear HR Department,',
    bodyFr:
      'Employé(e) au sein de [Nom de l’entreprise] en qualité de [Poste] depuis le [Date d’embauche], je sollicite par la présente la délivrance d’une attestation de travail (et, le cas échéant, d’une attestation de congé) dans le cadre de [Dossier bancaire / Demande de visa / Démarche administrative].\n\nJe vous remercie par avance pour la diligence accordée à cette demande.',
    bodyEn:
      'As an employee of [Company Name] serving as [Job Title] since [Start Date], I kindly request an official Employment Verification Letter / No Objection Certificate for [Visa Application / Banking / Administrative Purposes].\n\nThank you very much for your assistance and prompt processing.',
    closingFr: 'Veuillez agréer, Madame, Monsieur, l’expression de ma considération distinguée.',
    closingEn: 'Thank you for your support. Best regards,',
    detailsHintFr: 'Ex : Pour dossier visa Schengen ou crédit bancaire, dates de congé approuvées...',
    detailsHintEn: 'E.g., Needed for Schengen visa or bank loan, approved leave dates...',
  },
  {
    id: 'demande-conge',
    category: 'job',
    nameFr: 'Demande de congé',
    nameEn: 'Leave Request Letter',
    descFr: 'Congés payés, congé exceptionnel ou permission d’absence',
    descEn: 'Annual paid leave or personal time-off request',
    subjectFr: 'Objet : Demande de congé du [Date début] au [Date fin]',
    subjectEn: 'Subject: Leave Request — [Start Date] to [End Date]',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'Dear [Manager Name],',
    bodyFr:
      'Je viens par la présente solliciter votre accord pour bénéficier d’un congé de [Nombre de jours] jours, du [Date de début] au [Date de fin] inclus, avec une reprise du travail prévue le [Date de reprise].\n\nAvant mon départ, je m’assurerai que l’ensemble de mes tâches urgentes soient finalisées et qu’un relais soit organisé avec [Nom du collègue] pour assurer la continuité du service.',
    bodyEn:
      'I am writing to request [Number of Days] days of leave from [Start Date] through [End Date], returning to work on [Return Date].\n\nPrior to my absence, I will complete all urgent deliverables and coordinate with [Colleague Name] to ensure seamless coverage of my responsibilities.',
    closingFr: 'En vous remerciant par avance pour votre compréhension, je vous prie d’agréer mes salutations distinguées.',
    closingEn: 'Thank you for considering my request. Best regards,',
    detailsHintFr: 'Ex : 10 jours de congés annuels en août, relais assuré par Marc...',
    detailsHintEn: 'E.g., 10 days annual leave in August, handoff covered by Marc...',
  },
  {
    id: 'attestation-honneur',
    category: 'admin',
    nameFr: 'Attestation sur l’honneur',
    nameEn: 'Sworn Declaration',
    descFr: 'Déclaration officielle de résidence, célibat, perte ou situation',
    descEn: 'Formal personal declaration for administrative filings',
    subjectFr: 'Objet : Attestation sur l’honneur',
    subjectEn: 'Subject: Sworn Statement / Declaration on Honor',
    greetingFr: 'À qui de droit,',
    greetingEn: 'To Whom It May Concern,',
    bodyFr:
      'Je soussigné(e) [Nom et Prénom], né(e) le [Date de naissance] à [Lieu de naissance], demeurant à [Adresse complète], titulaire de la pièce d’identité n° [Numéro CNI/Passeport], atteste sur l’honneur que [Précisez le fait déclaré clairement].\n\nJ’ai conscience que cette attestation pourra être produite en justice et que toute fausse déclaration de ma part m’expose à des sanctions pénales.',
    bodyEn:
      'I, the undersigned [Full Name], born on [Date of Birth] in [Place of Birth], residing at [Full Address], holder of ID/Passport No. [ID Number], hereby solemnly declare on my honor that [Clearly state the declared fact].\n\nI acknowledge that this statement may be used for official purposes and that any false declaration is punishable by law.',
    closingFr: 'Fait pour servir et valoir ce que de droit.',
    closingEn: 'Signed and declared in good faith,',
    detailsHintFr: 'Ex : Attestation de résidence, perte de document, soutien familial...',
    detailsHintEn: 'E.g., Proof of residence, lost document statement, family support...',
  },
  {
    id: 'procuration',
    category: 'admin',
    nameFr: 'Procuration',
    nameEn: 'Power of Attorney / Authorization',
    descFr: 'Autoriser une personne de confiance à agir en votre nom',
    descEn: 'Authorize a trusted representative to act on your behalf',
    subjectFr: 'Objet : Procuration pour [Démarche précise]',
    subjectEn: 'Subject: Letter of Authorization / Power of Attorney',
    greetingFr: 'À qui de droit,',
    greetingEn: 'To Whom It May Concern,',
    bodyFr:
      'Je soussigné(e) [Votre nom complet], titulaire de la pièce d’identité n° [Votre n° CNI/Passeport], demeurant à [Votre adresse], donne par la présente procuration à M./Mme [Nom complet du mandataire], titulaire de la pièce d’identité n° [N° pièce mandataire], pour effectuer en mon nom la démarche suivante : [Retrait de document / Opération bancaire / Signature].\n\nLa présente procuration est valable du [Date début] au [Date fin].',
    bodyEn:
      'I, [Your Full Name], holder of ID/Passport No. [Your ID Number], residing at [Your Address], hereby authorize [Representative Full Name], holder of ID/Passport No. [Representative ID Number], to act on my behalf for the following purpose: [Collect document / Banking matter / Official filing].\n\nThis authorization is valid from [Start Date] to [End Date].',
    closingFr: 'Fait pour servir et valoir ce que de droit.',
    closingEn: 'Sincerely,',
    detailsHintFr: 'Ex : Retrait de diplôme, passeport ou colis à la poste par mon frère...',
    detailsHintEn: 'E.g., Authorizing my brother to collect my diploma or bank card...',
  },
  {
    id: 'reclamation',
    category: 'admin',
    nameFr: 'Lettre de réclamation',
    nameEn: 'Formal Complaint Letter',
    descFr: 'Contester une facture, un retard, un service ou un colis',
    descEn: 'Address billing errors, service issues, or delayed deliveries',
    subjectFr: 'Objet : Réclamation concernant [Référence / Service]',
    subjectEn: 'Subject: Formal Complaint Regarding [Order / Account Reference]',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'Dear Customer Service Team,',
    bodyFr:
      'Je me permets de vous contacter au sujet de [Service / Commande / Facture n° ...], en date du [Date]. Malgré mes attentes, j’ai constaté le problème suivant : [Description claire des faits].\n\nEn conséquence, je vous saurais gré de bien vouloir procéder à [Remboursement / Régularisation / Remplacement] dans un délai raisonnable de [Nombre de jours] jours.',
    bodyEn:
      'I am writing to formally raise a complaint regarding [Service / Order / Invoice No. ...] dated [Date]. Specifically, the following issue occurred: [Clear factual description].\n\nI kindly request that you resolve this matter via [Refund / Billing Correction / Replacement] within [Number of Days] business days.',
    closingFr: 'Dans l’attente d’un retour rapide de votre part, veuillez agréer mes salutations distinguées.',
    closingEn: 'I look forward to your prompt resolution. Sincerely,',
    detailsHintFr: 'Ex : Facturation en double opérateur mobile, colis non livré depuis 15 jours...',
    detailsHintEn: 'E.g., Duplicate mobile billing charge, undelivered order for 15 days...',
  },
  {
    id: 'preavis-logement',
    category: 'housing',
    nameFr: 'Préavis de logement',
    nameEn: 'Tenancy Termination Notice',
    descFr: 'Notifier votre propriétaire de la fin de votre bail',
    descEn: 'Formal move-out notice to your landlord or agency',
    subjectFr: 'Objet : Notification de résiliation de bail — Préavis de départ',
    subjectEn: 'Subject: Notice to Vacate Rental Property',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'Dear [Landlord / Property Manager],',
    bodyFr:
      'Locataire du logement situé au [Adresse du logement], je vous informe par la présente de ma décision de mettre fin à mon contrat de location.\n\nConformément au délai de préavis prévu au bail, je libérerai les lieux le [Date de départ]. Je reste disponible pour convenir d’une date pour l’état des lieux de sortie, la remise des clés et la restitution du dépôt de garantie.',
    bodyEn:
      'As the current tenant of [Property Address], please accept this letter as formal notice of my intention to terminate my lease agreement.\n\nIn accordance with our lease notice period, I will vacate the premises on [Move-Out Date]. Please let me know a convenient time to schedule the final inspection, key handover, and security deposit return.',
    closingFr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
    closingEn: 'Thank you for your cooperation. Sincerely,',
    detailsHintFr: 'Ex : Appartement 3 pièces Cocody, préavis 1 mois, départ prévu le 30 juin...',
    detailsHintEn: 'E.g., 2-bedroom apartment, 30 days notice, moving out June 30...',
  },
  {
    id: 'justification-absence',
    category: 'housing',
    nameFr: 'Justification d’absence',
    nameEn: 'Absence Justification Letter',
    descFr: 'Justifier une absence scolaire, universitaire ou professionnelle',
    descEn: 'Explain a school, university, or workplace absence',
    subjectFr: 'Objet : Justification d’absence du [Date]',
    subjectEn: 'Subject: Absence Explanation Letter — [Date]',
    greetingFr: 'Madame, Monsieur,',
    greetingEn: 'Dear [Principal / Professor / Manager],',
    bodyFr:
      'Par la présente, je vous informe que [Je / Mon enfant Nom] n’a pas pu assister aux cours / au travail le [Date(s)] en raison de [Raison médicale / Impératif familial].\n\nVous trouverez ci-joint le justificatif correspondant. Toutes les dispositions sont prises pour rattraper le programme manqué.',
    bodyEn:
      'Please accept this letter as formal explanation for [my / my child’s] absence on [Date(s)] due to [Medical / Family Reason].\n\nSupporting documentation is attached for your records, and all missed coursework/tasks will be caught up promptly.',
    closingFr: 'En vous remerciant pour votre compréhension, veuillez agréer mes salutations respectueuses.',
    closingEn: 'Thank you for your understanding. Sincerely,',
    detailsHintFr: 'Ex : Absence de 2 jours pour consultation médicale, certificat médical joint...',
    detailsHintEn: 'E.g., 2-day medical absence, doctor note attached...',
  },
  {
    id: 'demande-inscription',
    category: 'housing',
    nameFr: 'Demande d’inscription / Admission',
    nameEn: 'School / University Admission Request',
    descFr: 'Inscription scolaire, universitaire ou formation',
    descEn: 'Application for school, university, or training admission',
    subjectFr: 'Objet : Demande d’inscription en [Classe / Programme]',
    subjectEn: 'Subject: Application for Admission — [Program / Grade]',
    greetingFr: 'Madame, Monsieur le Directeur,',
    greetingEn: 'Dear Admissions Committee,',
    bodyFr:
      'J’ai l’honneur de solliciter mon inscription (ou celle de mon enfant [Nom]) en [Classe / Filière] au sein de votre établissement pour l’année académique [Année].\n\nAttiré(e) par la qualité de votre enseignement et les résultats de votre établissement, je joins à cette demande l’ensemble des bulletins et pièces administratives requis.',
    bodyEn:
      'I respectfully submit this application for admission into [Program / Grade] at [Institution Name] for the [Academic Year] session.\n\nDrawn by your institution’s strong academic reputation, I have enclosed all required transcripts and supporting records for your consideration.',
    closingFr: 'Dans l’attente d’une réponse favorable, je vous prie d’agréer mes salutations très respectueuses.',
    closingEn: 'Thank you for considering this application. Sincerely,',
    detailsHintFr: 'Ex : Admission en Master Finance, mention Bien en Licence...',
    detailsHintEn: 'E.g., Master in Finance admission, graduated with honors...',
  },
  {
    id: 'partenariat',
    category: 'business',
    nameFr: 'Proposition de partenariat / Affaires',
    nameEn: 'Business Partnership Proposal',
    descFr: 'Proposer une collaboration commerciale ou institutionnelle',
    descEn: 'Propose a commercial, supplier, or institutional collaboration',
    subjectFr: 'Objet : Proposition de collaboration commerciale',
    subjectEn: 'Subject: Business Partnership Proposal',
    greetingFr: 'Madame, Monsieur le Directeur,',
    greetingEn: 'Dear [Decision Maker],',
    bodyFr:
      'Nous représentons [Nom de votre entreprise], spécialisée dans [Votre secteur d’activité]. Impressionnés par le développement de [Entreprise destinataire], nous souhaitons vous proposer un partenariat stratégique autour de [Objet de la collaboration].\n\nNotre offre vous permettrait de bénéficier de [Avantages clés / Valeur ajoutée]. Nous serions ravis d’organiser une courte rencontre cette semaine afin d’en discuter concrètement.',
    bodyEn:
      'On behalf of [Your Company], specializing in [Your Sector], I am writing to propose a mutually beneficial partnership with [Recipient Company] focused on [Collaboration Area].\n\nBy working together, we can deliver [Key Value / Benefits]. We would appreciate the opportunity to schedule a brief meeting to discuss next steps.',
    closingFr: 'Dans l’attente de notre échange, veuillez agréer nos salutations professionnelles distinguées.',
    closingEn: 'Looking forward to connecting. Warm regards,',
    detailsHintFr: 'Ex : Agence digitale proposant création de site + marketing, rendez-vous souhaité...',
    detailsHintEn: 'E.g., Digital agency offering web + marketing support, requesting a 20-min call...',
  },
];

const ACCENT_OPTIONS = [
  { hex: '#1D4ED8', label: 'Royal Blue', bg: 'bg-blue-700' },
  { hex: '#0F244D', label: 'Navy', bg: 'bg-[#0F244D]' },
  { hex: '#047857', label: 'Emerald', bg: 'bg-emerald-700' },
  { hex: '#1E293B', label: 'Charcoal', bg: 'bg-slate-800' },
  { hex: '#9F1239', label: 'Burgundy', bg: 'bg-rose-800' },
];

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [0.11, 0.3, 0.85];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function toWinAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function removeWhiteBgFromImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 520;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
          if (lum > 228 && maxDiff < 26) {
            d[i + 3] = 0;
          } else if (lum > 195 && maxDiff < 22) {
            d[i + 3] = Math.round(((228 - lum) / 33) * d[i + 3]);
          }
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Could not read signature image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not load image file'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface SmartLetterStudioModalProps {
  locale: UILocale;
  profileDefaults?: ProfileDefaults;
  onToggleLocale?: () => void;
  onRequestPaidExport?: (
    docId: string,
    title: string,
    actionLabel: string,
    isPrint: boolean,
    execute: () => void | Promise<void>
  ) => void;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
}

export const SmartLetterStudioModal: React.FC<SmartLetterStudioModalProps> = ({
  locale,
  profileDefaults,
  onToggleLocale,
  onRequestPaidExport,
  onClose,
  onNotify,
}) => {
  const isFr = locale === 'fr';
  const [category, setCategory] = useState<LetterCategory>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('visa-cover');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isFr ? 'fr-FR' : 'en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [isFr]);

  const initialPreset = SMART_LETTER_PRESETS[0];

  const [senderName, setSenderName] = useState(() =>
    [profileDefaults?.firstName, profileDefaults?.lastName].filter(Boolean).join(' ')
  );
  const [senderPhone, setSenderPhone] = useState(() => profileDefaults?.phone || '');
  const [senderEmail, setSenderEmail] = useState(() => profileDefaults?.email || '');
  const [senderAddress, setSenderAddress] = useState(() =>
    [profileDefaults?.address, profileDefaults?.city].filter(Boolean).join(', ')
  );
  const [city, setCity] = useState(() => profileDefaults?.city || 'Abidjan');
  const [dateStr, setDateStr] = useState(todayFormatted);

  const [recipientName, setRecipientName] = useState('');
  const [recipientOrg, setRecipientOrg] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');

  const [subject, setSubject] = useState(() =>
    isFr ? initialPreset.subjectFr : initialPreset.subjectEn
  );
  const [greeting, setGreeting] = useState(() =>
    isFr ? initialPreset.greetingFr : initialPreset.greetingEn
  );
  const [body, setBody] = useState(() => (isFr ? initialPreset.bodyFr : initialPreset.bodyEn));
  const [closing, setClosing] = useState(() =>
    isFr ? initialPreset.closingFr : initialPreset.closingEn
  );
  const [keyDetails, setKeyDetails] = useState('');
  const [accentHex, setAccentHex] = useState('#1D4ED8');
  const [fontStyle, setFontStyle] = useState<'sans' | 'serif'>('serif');

  // Signature state
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>('');
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [sigTab, setSigTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState(senderName || '');
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  // AI state
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const activePreset =
    SMART_LETTER_PRESETS.find((p) => p.id === selectedPresetId) || SMART_LETTER_PRESETS[0];

  const filteredPresets = useMemo(
    () =>
      category === 'all'
        ? SMART_LETTER_PRESETS
        : SMART_LETTER_PRESETS.filter((p) => p.category === category),
    [category]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sigModalOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, sigModalOpen]);

  const applyPreset = (preset: SmartLetterPreset) => {
    setSelectedPresetId(preset.id);
    setSubject(isFr ? preset.subjectFr : preset.subjectEn);
    setGreeting(isFr ? preset.greetingFr : preset.greetingEn);
    setBody(isFr ? preset.bodyFr : preset.bodyEn);
    setClosing(isFr ? preset.closingFr : preset.closingEn);
    setAiReply(null);
    setError(null);
  };

  const runAiLetterAction = async (action: 'generate' | 'polish' | 'translate-fr' | 'translate-en') => {
    setError(null);
    setAiReply(null);
    setAiBusy(true);
    try {
      const res = await fetch('/api/ai/document-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'smart-letter',
          action,
          locale,
          templateType: isFr ? activePreset.nameFr : activePreset.nameEn,
          sender: {
            name: senderName,
            phone: senderPhone,
            email: senderEmail,
            address: senderAddress,
          },
          recipient: {
            name: recipientName,
            organization: recipientOrg,
            address: recipientAddress,
          },
          city,
          date: dateStr,
          subject,
          details: keyDetails,
          currentBody: body,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.letter) {
        throw new Error(
          payload?.error ||
            (isFr ? 'Impossible de traiter la lettre avec l’IA.' : 'Could not process letter with AI.')
        );
      }
      const next = payload.letter;
      if (next.subject) setSubject(String(next.subject));
      if (next.greeting) setGreeting(String(next.greeting));
      if (next.body) setBody(String(next.body));
      if (next.closing) setClosing(String(next.closing));
      setAiReply(
        String(
          next.reply ||
            (isFr ? 'Lettre rédigée et mise en forme.' : 'Letter drafted and polished.')
        )
      );
      onNotify?.(
        isFr ? 'Lettre optimisée par l’IA' : 'Letter updated by AI'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Erreur IA temporaire.'
          : 'Temporary AI error.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  // Signature pad helpers
  const getSigPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    sigDrawingRef.current = true;
    const pt = getSigPoint(e);
    ctx.strokeStyle = '#0F244D';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getSigPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleSigUp = () => {
    sigDrawingRef.current = false;
  };

  const clearSigCanvas = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const applySignature = () => {
    if (sigTab === 'draw') {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      setSignatureDataUrl(canvas.toDataURL('image/png'));
    } else if (sigTab === 'type') {
      const name = typedSig.trim() || senderName.trim();
      if (!name) return;
      const canvas = document.createElement('canvas');
      canvas.width = 520;
      canvas.height = 150;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = 'italic 54px Georgia, "Times New Roman", serif';
        ctx.fillStyle = '#0F244D';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, 16, 82);
        setSignatureDataUrl(canvas.toDataURL('image/png'));
      }
    }
    setSigModalOpen(false);
  };

  const handleUploadSignature = async (file: File) => {
    try {
      const cleaned = await removeWhiteBgFromImage(file);
      setSignatureDataUrl(cleaned);
      setSigModalOpen(false);
      onNotify?.(isFr ? 'Signature importée avec fond transparent' : 'Signature imported with clean background');
    } catch {
      setError(isFr ? 'Impossible d’importer cette image de signature.' : 'Could not import signature image.');
    }
  };

  // Vector PDF export (download or direct real-file WhatsApp share)
  const buildAndDownloadPdf = async (shareAfterBuild = false) => {
    setExporting(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const regular = await pdfDoc.embedFont(
        fontStyle === 'serif' ? StandardFonts.TimesRoman : StandardFonts.Helvetica
      );
      const bold = await pdfDoc.embedFont(
        fontStyle === 'serif' ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
      );

      const pageW = 595.28;
      const pageH = 841.89;
      const marginX = 56;
      const maxW = pageW - marginX * 2;
      const [ar, ag, ab] = hexToRgbTuple(accentHex);
      const accentColor = rgb(ar, ag, ab);
      const ink = rgb(0.08, 0.12, 0.22);
      const muted = rgb(0.35, 0.4, 0.48);

      let page = pdfDoc.addPage([pageW, pageH]);
      // Top accent strip
      page.drawRectangle({ x: 0, y: pageH - 8, width: pageW, height: 8, color: accentColor });
      let y = pageH - 54;

      const ensureSpace = (needed: number) => {
        if (y - needed < 56) {
          page = pdfDoc.addPage([pageW, pageH]);
          y = pageH - 56;
        }
      };

      const drawWrapped = (
        text: string,
        opts: { size: number; lh: number; font: typeof regular; color: ReturnType<typeof rgb>; align?: 'left' | 'right' }
      ) => {
        const paras = toWinAnsiSafe(text).split('\n');
        for (const para of paras) {
          const words = para.trim().split(/\s+/).filter(Boolean);
          if (words.length === 0) {
            y -= opts.lh * 0.55;
            continue;
          }
          const lines: string[] = [];
          let cur = '';
          for (const w of words) {
            const cand = cur ? `${cur} ${w}` : w;
            if (opts.font.widthOfTextAtSize(cand, opts.size) <= maxW) {
              cur = cand;
            } else {
              if (cur) lines.push(cur);
              cur = w;
            }
          }
          if (cur) lines.push(cur);
          for (const line of lines) {
            ensureSpace(opts.lh);
            const w = opts.font.widthOfTextAtSize(line, opts.size);
            const x = opts.align === 'right' ? pageW - marginX - w : marginX;
            page.drawText(line, { x, y, size: opts.size, font: opts.font, color: opts.color });
            y -= opts.lh;
          }
        }
      };

      // Sender block (top-left)
      const senderLines = [senderName, senderAddress, senderPhone, senderEmail].filter(Boolean);
      senderLines.forEach((line, idx) => {
        drawWrapped(line, {
          size: idx === 0 ? 12 : 10,
          lh: 15,
          font: idx === 0 ? bold : regular,
          color: idx === 0 ? ink : muted,
        });
      });

      // City & Date (right aligned)
      const dateLine = [city, dateStr].filter(Boolean).join(', ');
      if (dateLine) {
        y -= 6;
        drawWrapped(dateLine, { size: 10, lh: 15, font: regular, color: muted, align: 'right' });
      }

      // Recipient block (right aligned for FR formal style)
      const recLines = [recipientOrg, recipientName, recipientAddress].filter(Boolean);
      if (recLines.length > 0) {
        y -= 8;
        recLines.forEach((line, idx) => {
          drawWrapped(line, {
            size: idx === 0 ? 11 : 10,
            lh: 15,
            font: idx === 0 ? bold : regular,
            color: idx === 0 ? ink : muted,
            align: isFr ? 'right' : 'left',
          });
        });
      }

      // Subject
      if (subject.trim()) {
        y -= 14;
        drawWrapped(subject.trim(), { size: 11.5, lh: 17, font: bold, color: accentColor });
        page.drawLine({
          start: { x: marginX, y: y + 4 },
          end: { x: pageW - marginX, y: y + 4 },
          thickness: 0.7,
          color: rgb(0.84, 0.89, 0.96),
        });
        y -= 10;
      }

      // Greeting
      if (greeting.trim()) {
        drawWrapped(greeting.trim(), { size: 11, lh: 17, font: regular, color: ink });
        y -= 6;
      }

      // Body
      drawWrapped(body, { size: 11, lh: 17.5, font: regular, color: ink });

      // Closing
      if (closing.trim()) {
        y -= 10;
        drawWrapped(closing.trim(), { size: 11, lh: 17, font: regular, color: ink });
      }

      // Signature image & name
      y -= 10;
      if (signatureDataUrl) {
        try {
          ensureSpace(64);
          const png = await pdfDoc.embedPng(dataUrlToUint8Array(signatureDataUrl));
          const dims = png.scale(0.32);
          const drawW = Math.min(150, dims.width);
          const drawH = Math.min(54, (dims.height / Math.max(1, dims.width)) * drawW);
          page.drawImage(png, { x: marginX, y: y - drawH, width: drawW, height: drawH });
          y -= drawH + 8;
        } catch {
          // Skip invalid signature image
        }
      }
      if (senderName.trim()) {
        drawWrapped(senderName.trim(), { size: 11, lh: 16, font: bold, color: ink });
      }

      const bytes = await pdfDoc.save();
      const safeName = (isFr ? activePreset.nameFr : activePreset.nameEn)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const fileName = `sweeto-${safeName || 'lettre'}.pdf`;
      if (shareAfterBuild) {
        const res = await shareRealFile(blob, fileName, {
          title: subject.trim() || (isFr ? activePreset.nameFr : activePreset.nameEn),
          locale,
        });
        if (res.message) onNotify?.(res.message);
      } else {
        triggerBlobDownload(blob, fileName);
        onNotify?.(isFr ? 'Lettre PDF téléchargée' : 'Letter PDF downloaded');
      }
    } finally {
      setExporting(false);
    }
  };

  const buildAndDownloadWord = async () => {
    setExporting(true);
    try {
      const blocks: EditableDocument['blocks'] = [];
      const senderStr = [senderName, senderAddress, senderPhone, senderEmail].filter(Boolean).join('\n');
      if (senderStr) {
        blocks.push({ id: createBlockId(), type: 'paragraph', text: senderStr, align: 'left' });
      }
      const dateLine = [city, dateStr].filter(Boolean).join(', ');
      if (dateLine) {
        blocks.push({ id: createBlockId(), type: 'paragraph', text: dateLine, align: 'right' });
      }
      const recStr = [recipientOrg, recipientName, recipientAddress].filter(Boolean).join('\n');
      if (recStr) {
        blocks.push({
          id: createBlockId(),
          type: 'paragraph',
          text: recStr,
          align: isFr ? 'right' : 'left',
        });
      }
      if (subject.trim()) {
        blocks.push({ id: createBlockId(), type: 'heading', text: subject.trim(), bold: true, align: 'left' });
      }
      if (greeting.trim()) {
        blocks.push({ id: createBlockId(), type: 'paragraph', text: greeting.trim(), align: 'left' });
      }
      body
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .forEach((para) => {
          blocks.push({ id: createBlockId(), type: 'paragraph', text: para, align: 'left' });
        });
      if (closing.trim()) {
        blocks.push({ id: createBlockId(), type: 'paragraph', text: closing.trim(), align: 'left' });
      }
      if (senderName.trim()) {
        blocks.push({ id: createBlockId(), type: 'subheading', text: senderName.trim(), bold: true, align: 'left' });
      }
      await exportEditableDocToWord({
        title: isFr ? activePreset.nameFr : activePreset.nameEn,
        sourceFilename: `${activePreset.id}.docx`,
        paperSize: 'a4',
        fontStyle,
        accentHex,
        blocks,
      });
      onNotify?.(isFr ? 'Lettre Word (.docx) téléchargée' : 'Word (.docx) letter downloaded');
    } finally {
      setExporting(false);
    }
  };

  const printLetter = () => {
    const win = window.open('', '_blank', 'width=900,height=1050');
    if (!win) {
      window.print();
      return;
    }
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
    win.document.write(`<!doctype html><html><head><title>${esc(subject || activePreset.nameFr)}</title><style>
      body { font-family: ${fontStyle === 'serif' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif'}; margin: 0; padding: 48px 58px; color: #0f172a; line-height: 1.65; }
      .bar { position: fixed; top: 0; left: 0; right: 0; height: 6px; background: ${accentHex}; }
      .meta { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 28px; font-size: 13px; color: #334155; }
      .right { text-align: right; }
      .subject { font-weight: 700; color: ${accentHex}; font-size: 15px; border-bottom: 1px solid #dbeafe; padding-bottom: 8px; margin-bottom: 20px; }
      .body { font-size: 14px; white-space: pre-wrap; }
      .sig { margin-top: 24px; }
      .sig img { max-height: 60px; display: block; margin-bottom: 6px; }
      @media print { body { padding: 36px 46px; } }
    </style></head><body>
      <div class="bar"></div>
      <div class="meta">
        <div><strong>${esc(senderName)}</strong><br/>${esc(senderAddress)}<br/>${esc(senderPhone)}<br/>${esc(senderEmail)}</div>
        <div class="right">${esc([city, dateStr].filter(Boolean).join(', '))}<br/><br/><strong>${esc(recipientOrg)}</strong><br/>${esc(recipientName)}<br/>${esc(recipientAddress)}</div>
      </div>
      <div class="subject">${esc(subject)}</div>
      <p>${esc(greeting)}</p>
      <div class="body">${esc(body)}</div>
      <p style="margin-top:18px;">${esc(closing)}</p>
      <div class="sig">${signatureDataUrl ? `<img src="${signatureDataUrl}" alt="Signature"/>` : ''}<strong>${esc(senderName)}</strong></div>
      <script>window.onload=function(){setTimeout(function(){window.print();},200);}</script>
    </body></html>`);
    win.document.close();
  };

  const triggerExport = (format: 'pdf' | 'word' | 'print' | 'share') => {
    const title = isFr ? activePreset.nameFr : activePreset.nameEn;
    const docId = `smart_letter_${activePreset.id}`;
    const label =
      format === 'pdf'
        ? 'PDF'
        : format === 'share'
        ? 'WhatsApp (PDF)'
        : format === 'word'
        ? 'Word (.docx)'
        : isFr
        ? 'Impression'
        : 'Print';
    const exec = () => {
      if (format === 'pdf') return buildAndDownloadPdf(false);
      if (format === 'share') return buildAndDownloadPdf(true);
      if (format === 'word') return buildAndDownloadWord();
      printLetter();
    };
    if (onRequestPaidExport) {
      onRequestPaidExport(docId, title, label, format === 'print', exec);
    } else {
      void exec();
    }
  };

  const categoryTabs: { id: LetterCategory; labelFr: string; labelEn: string }[] = [
    { id: 'all', labelFr: `Tous (${SMART_LETTER_PRESETS.length})`, labelEn: `All (${SMART_LETTER_PRESETS.length})` },
    { id: 'admin', labelFr: 'Administratif & Visa', labelEn: 'Admin & Visa' },
    { id: 'job', labelFr: 'Emploi & RH', labelEn: 'Job & HR' },
    { id: 'housing', labelFr: 'Logement & École', labelEn: 'Housing & School' },
    { id: 'business', labelFr: 'Affaires', labelEn: 'Business' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Studio Courriers & Lettres IA' : 'Smart Letter Creator'}
      className="fixed inset-0 z-50 bg-[#F4F7FC] text-[#0F244D] [color-scheme:light] flex flex-col overflow-hidden"
    >
      {/* Top Studio Header */}
      <header className="shrink-0 h-14 sm:h-16 px-2.5 sm:px-6 bg-white border-b border-slate-200/85 flex items-center justify-between gap-1.5 sm:gap-2 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Retour' : 'Back'}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#071738] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{isFr ? 'Retour' : 'Back'}</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[13px] sm:text-base font-extrabold text-[#071738] truncate">
                <span className="sm:hidden">{isFr ? 'Courriers IA' : 'Smart Letters'}</span>
                <span className="hidden sm:inline">
                  {isFr ? 'Studio 03 · Courriers & Lettres IA' : 'Studio 03 · Smart Letter Creator'}
                </span>
              </h1>
              <p className="hidden md:block text-[11px] text-slate-500 truncate">
                {isFr
                  ? 'Lettres officielles, Visa, RH & Administratif — créez gratuitement, payez au téléchargement.'
                  : 'Official, Visa, HR & Admin letters — draft free, pay only to download or print.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Edit/Preview toggle */}
          <div className="flex lg:hidden rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                mobileTab === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <FilePenLine className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{isFr ? 'Éditer' : 'Edit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                mobileTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{isFr ? 'Aperçu' : 'Preview'}</span>
            </button>
          </div>

          {onToggleLocale && (
            <button
              type="button"
              onClick={onToggleLocale}
              className="px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 text-[11px] sm:text-xs font-bold text-[#071738] inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              <span>{locale.toUpperCase()}</span>
            </button>
          )}
        </div>
      </header>

      {/* Step 1: Category Filter & Template Shelf */}
      <div className="shrink-0 bg-white border-b border-slate-200/80 px-3 sm:px-6 py-3 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {categoryTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                category === tab.id
                  ? 'bg-[#071738] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {isFr ? tab.labelFr : tab.labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {filteredPresets.map((preset) => {
            const active = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`shrink-0 w-52 text-left rounded-xl border px-3 py-2 transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/15'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold text-[#071738] truncate">
                    {isFr ? preset.nameFr : preset.nameEn}
                  </span>
                  {(preset.badgeFr || preset.badgeEn) && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9.5px] font-bold">
                      {isFr ? preset.badgeFr : preset.badgeEn}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                  {isFr ? preset.descFr : preset.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left: Guided Form + AI Controls */}
        <div
          className={`${
            mobileTab === 'edit' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[46%] xl:w-[44%] border-r border-slate-200/80 bg-white overflow-y-auto`}
        >
          <div className="p-4 sm:p-5 space-y-5 pb-28">
            {/* AI Power Box */}
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Assistant IA — Rédaction complète' : 'AI Writer — Do It Completely'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isFr
                        ? 'Donnez vos informations clés et laissez l’IA rédiger ou formaliser la lettre.'
                        : 'Provide your key facts and let AI draft, polish, or translate the letter.'}
                    </div>
                  </div>
                </div>
              </div>

              <textarea
                rows={3}
                value={keyDetails}
                onChange={(e) => setKeyDetails(e.target.value)}
                placeholder={isFr ? activePreset.detailsHintFr : activePreset.detailsHintEn}
                className="w-full rounded-xl border border-blue-200/90 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void runAiLetterAction('generate')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  <span>{isFr ? 'Rédiger complètement avec l’IA' : 'Generate Complete Letter'}</span>
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void runAiLetterAction('polish')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 disabled:opacity-60 text-[#071738] text-xs font-bold transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Corriger & Formaliser' : 'Polish & Formalize'}</span>
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void runAiLetterAction(isFr ? 'translate-en' : 'translate-fr')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-xs font-bold transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isFr ? 'Traduire en EN' : 'Translate to FR'}</span>
                </button>
              </div>

              {aiReply && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-start gap-2">
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{aiReply}</span>
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}
            </div>

            {/* Sender & Recipient */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 p-3.5 bg-slate-50/50">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {isFr ? 'Expéditeur (Vous)' : 'Sender (You)'}
                </div>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={isFr ? 'Nom complet' : 'Your full name'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <input
                  type="text"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder={isFr ? 'Téléphone' : 'Phone number'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <input
                  type="text"
                  value={senderAddress}
                  onChange={(e) => setSenderAddress(e.target.value)}
                  placeholder={isFr ? 'Adresse / Quartier' : 'Address'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 p-3.5 bg-slate-50/50">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {isFr ? 'Destinataire' : 'Recipient'}
                </div>
                <input
                  type="text"
                  value={recipientOrg}
                  onChange={(e) => setRecipientOrg(e.target.value)}
                  placeholder={isFr ? 'Ambassade / Entreprise / École' : 'Embassy / Company / School'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={isFr ? 'Nom ou service (ex. M. le Consul)' : 'Recipient name or title'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <input
                  type="text"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder={isFr ? 'Adresse du destinataire' : 'Recipient address'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isFr ? 'Ville' : 'City'}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                  />
                  <input
                    type="text"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    placeholder="Date"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Letter Content */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isFr ? 'Objet' : 'Subject Line'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#071738]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isFr ? 'Formule d’appel' : 'Greeting'}
                </label>
                <input
                  type="text"
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isFr ? 'Corps de la lettre' : 'Letter Body'}
                </label>
                <textarea
                  rows={9}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs leading-relaxed text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isFr ? 'Formule de politesse' : 'Closing'}
                </label>
                <input
                  type="text"
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                />
              </div>
            </div>

            {/* Styling & Signature */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 p-3.5 bg-slate-50/60">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">
                  {isFr ? 'Style :' : 'Style:'}
                </span>
                {ACCENT_OPTIONS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setAccentHex(c.hex)}
                    title={c.label}
                    className={`w-6 h-6 rounded-full ${c.bg} transition-transform ${
                      accentHex === c.hex ? 'ring-2 ring-offset-2 ring-blue-600 scale-110' : ''
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setFontStyle((f) => (f === 'serif' ? 'sans' : 'serif'))}
                  className="ml-2 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                >
                  {fontStyle === 'serif' ? 'Serif' : 'Sans'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTypedSig(senderName);
                    setSigModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-xs font-bold text-blue-700"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>
                    {signatureDataUrl
                      ? isFr
                        ? 'Modifier la signature'
                        : 'Change Signature'
                      : isFr
                      ? 'Ajouter ma signature'
                      : 'Add Signature'}
                  </span>
                </button>
                {signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => setSignatureDataUrl('')}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title={isFr ? 'Supprimer la signature' : 'Remove signature'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Crisp Live A4 Sheet Preview */}
        <div
          className={`${
            mobileTab === 'preview' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 bg-[#E9EFF8] overflow-y-auto p-4 sm:p-8 justify-center items-start pb-28`}
        >
          <div
            className={`w-full max-w-[740px] bg-white rounded-xl shadow-[0_24px_60px_-24px_rgba(7,23,56,0.28)] ring-1 ring-slate-900/10 overflow-hidden ${
              fontStyle === 'serif' ? 'font-serif' : 'font-sans'
            }`}
          >
            <div style={{ backgroundColor: accentHex }} className="h-2 w-full" />
            <div className="p-7 sm:p-12 space-y-6 text-[13.5px] leading-relaxed text-slate-800">
              {/* Top Sender / Recipient */}
              <div className="flex flex-col sm:flex-row sm:justify-between gap-5 text-xs text-slate-600">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-[#071738]">
                    {senderName || (isFr ? '[Votre nom complet]' : '[Your Full Name]')}
                  </div>
                  {senderAddress && <div>{senderAddress}</div>}
                  {senderPhone && <div>{senderPhone}</div>}
                  {senderEmail && <div>{senderEmail}</div>}
                </div>
                <div className="sm:text-right space-y-0.5">
                  <div className="font-medium text-slate-500">
                    {[city, dateStr].filter(Boolean).join(', ')}
                  </div>
                  {(recipientOrg || recipientName || recipientAddress) && (
                    <div className="pt-2 space-y-0.5">
                      {recipientOrg && (
                        <div className="text-sm font-bold text-[#071738]">{recipientOrg}</div>
                      )}
                      {recipientName && <div>{recipientName}</div>}
                      {recipientAddress && <div>{recipientAddress}</div>}
                    </div>
                  )}
                </div>
              </div>

              {/* Subject */}
              {subject && (
                <div
                  style={{ color: accentHex }}
                  className="text-sm font-bold border-b border-blue-100 pb-2"
                >
                  {subject}
                </div>
              )}

              {/* Greeting + Body + Closing */}
              {greeting && <p className="font-medium text-slate-900">{greeting}</p>}
              <div className="whitespace-pre-wrap text-slate-800">{body}</div>
              {closing && <p className="pt-2 text-slate-800">{closing}</p>}

              {/* Signature */}
              <div className="pt-4 space-y-1.5">
                {signatureDataUrl && (
                  <img
                    src={signatureDataUrl}
                    alt="Signature"
                    className="h-14 max-w-[200px] object-contain"
                  />
                )}
                <div className="font-bold text-[#071738]">
                  {senderName || (isFr ? '[Signature]' : '[Signature]')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Sticky Bottom Action Bar */}
      <footer className="shrink-0 px-3 sm:px-6 py-3 bg-white border-t border-slate-200/90 flex flex-wrap items-center justify-between gap-2 shadow-[0_-8px_24px_-16px_rgba(7,23,56,0.16)]">
        <div className="text-[11px] sm:text-xs text-slate-500 hidden sm:block">
          {isFr
            ? 'Édition et aperçu 100% gratuits · Paiement uniquement au téléchargement/impression.'
            : 'Free to edit & preview · Pay only when downloading or printing.'}
        </div>
        <div className="flex flex-wrap items-center gap-2 ml-auto w-full sm:w-auto justify-end">
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('share')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs"
          >
            <Share2 className="w-4 h-4" />
            <span>{isFr ? 'WhatsApp (PDF)' : 'Share PDF'}</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('word')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#071738]"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Word (.docx)</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('print')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#071738]"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>{isFr ? 'Imprimer' : 'Print'}</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('pdf')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{isFr ? 'Télécharger PDF' : 'Download PDF'}</span>
          </button>
        </div>
      </footer>

      {/* Signature Modal (Draw / Type / Upload with auto white-bg removal) */}
      {sigModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#071738]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSigModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#071738]">
                {isFr ? 'Ajouter votre signature' : 'Add Your Signature'}
              </h3>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {(['draw', 'type', 'upload'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSigTab(t)}
                    className={`py-1.5 rounded-lg transition-colors ${
                      sigTab === t ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {t === 'draw'
                      ? isFr
                        ? 'Dessiner'
                        : 'Draw'
                      : t === 'type'
                      ? isFr
                        ? 'Taper'
                        : 'Type'
                      : isFr
                      ? 'Importer'
                      : 'Upload'}
                  </button>
                ))}
              </div>

              {sigTab === 'draw' && (
                <div className="space-y-2">
                  <canvas
                    ref={sigCanvasRef}
                    width={460}
                    height={150}
                    onPointerDown={handleSigDown}
                    onPointerMove={handleSigMove}
                    onPointerUp={handleSigUp}
                    onPointerLeave={handleSigUp}
                    className="w-full h-36 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 touch-none cursor-crosshair"
                  />
                  <button
                    type="button"
                    onClick={clearSigCanvas}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    {isFr ? 'Effacer le tracé' : 'Clear drawing'}
                  </button>
                </div>
              )}

              {sigTab === 'type' && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={typedSig}
                    onChange={(e) => setTypedSig(e.target.value)}
                    placeholder={isFr ? 'Votre nom' : 'Your full name'}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="h-24 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center font-serif italic text-3xl text-[#0F244D]">
                    {typedSig || senderName || 'Signature'}
                  </div>
                </div>
              )}

              {sigTab === 'upload' && (
                <label className="flex flex-col items-center justify-center gap-2 h-36 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 cursor-pointer text-center px-4">
                  <Upload className="w-6 h-6 text-blue-600" />
                  <span className="text-xs font-bold text-[#071738]">
                    {isFr
                      ? 'Importer une photo de signature (fond blanc retiré automatiquement)'
                      : 'Upload a photo of your signature (white background removed automatically)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadSignature(f);
                    }}
                  />
                </label>
              )}

              {sigTab !== 'upload' && (
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSigModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                  >
                    {isFr ? 'Annuler' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={applySignature}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    {isFr ? 'Insérer la signature' : 'Insert Signature'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
