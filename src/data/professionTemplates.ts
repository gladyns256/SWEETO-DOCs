import {
  BuiltInTemplateId,
  CVAccentId,
  CVBackgroundPatternId,
  CVColumnLayout,
  CVDocument,
  CVFontFamilyId,
  CVPhotoShape,
  CVSectionKey,
  PersonalOptionalFieldKey,
  ProfileDefaults,
  UILocale,
} from '../types/cv';
import { createBlankDocument, createId } from './presets';

export type ProfessionCategoryId =
  | 'public_safety'
  | 'medical'
  | 'engineering_tech'
  | 'business_finance'
  | 'education_social'
  | 'creative_media'
  | 'trades_logistics'
  | 'hospitality_entry';

export interface ProfessionCategoryMeta {
  id: ProfessionCategoryId;
  labelEn: string;
  labelFr: string;
}

export const PROFESSION_CATEGORIES: ProfessionCategoryMeta[] = [
  { id: 'public_safety', labelEn: 'Public Safety & Law', labelFr: 'Sécurité & Droit' },
  { id: 'medical', labelEn: 'Medical & Healthcare', labelFr: 'Médecine & Santé' },
  { id: 'engineering_tech', labelEn: 'Engineering & Tech', labelFr: 'Ingénierie & Tech' },
  { id: 'business_finance', labelEn: 'Business & Finance', labelFr: 'Finance & Gestion' },
  { id: 'education_social', labelEn: 'Education & Social', labelFr: 'Éducation & Social' },
  { id: 'creative_media', labelEn: 'Creative & Media', labelFr: 'Création & Médias' },
  { id: 'trades_logistics', labelEn: 'Trades, Logistics & Aviation', labelFr: 'Métiers, Transport & Aviation' },
  { id: 'hospitality_entry', labelEn: 'Hospitality & Entry', labelFr: 'Hôtellerie & Débutants' },
];

export interface ProfessionTemplatePreset {
  id: string;
  name: string;
  nameFr: string;
  category: ProfessionCategoryId;
  keywords: string[];
  requirementsSummary: string;
  requirementsSummaryFr: string;
  layout: BuiltInTemplateId;
  accent: CVAccentId;
  fontFamily: CVFontFamilyId;
  columnLayout?: CVColumnLayout;
  backgroundPattern?: CVBackgroundPatternId;
  photoShape?: CVPhotoShape;
  sampleName: [string, string];
  roleTitle: string;
  city: string;
  email: string;
  phone: string;
  licenseNumber?: string;
  securityClearance?: string;
  drivingLicense?: string;
  workAuthorization?: string;
  availability?: string;
  website?: string;
  linkedin?: string;
  customPersonalFields?: { label: string; value: string }[];
  summary: string;
  experience: {
    role: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    current?: boolean;
    highlights: string[];
  }[];
  education: {
    degree: string;
    institution: string;
    location: string;
    startDate: string;
    endDate: string;
    honors?: string;
  }[];
  skills: { name: string; level: string }[];
  certifications: { title: string; subtitle: string; date: string }[];
  languages: { name: string; level: string }[];
  courses?: { title: string; subtitle: string; date: string }[];
  achievements?: { title: string; subtitle: string; date: string }[];
  references?: { name: string; organization: string; phone: string; email: string }[];
  extraSection?: {
    title: string;
    items: { title: string; subtitle: string; date: string; description: string }[];
  };
}

export const PROFESSION_TEMPLATES: ProfessionTemplatePreset[] = [
  // -------------------------------------------------------------------------
  // 1. PUBLIC SAFETY & LAW (6)
  // -------------------------------------------------------------------------
  {
    id: 'police_officer',
    name: 'Police Officer',
    nameFr: 'Officier de Police',
    category: 'public_safety',
    keywords: ['police', 'cop', 'law enforcement', 'patrol', 'constable', 'gendarme', 'officer', 'badge'],
    requirementsSummary: 'POST Academy · Security Clearance · EVOC License · Tactical & CPR Certs',
    requirementsSummaryFr: 'École de Police · Habilitation · Conduite d’urgence · Secourisme',
    layout: 'executive',
    accent: 'cobalt',
    fontFamily: 'helvetica',
    photoShape: 'rounded',
    sampleName: ['Marcus', 'Vance'],
    roleTitle: 'Sworn Police Officer — Patrol & Community Safety',
    city: 'Chicago, IL',
    email: 'm.vance@publicsafety.example',
    phone: '+1 (312) 555-0194',
    licenseNumber: 'POST Certified #IL-78412',
    securityClearance: 'Law Enforcement Sensitive / Cleared',
    drivingLicense: 'EVOC / Emergency Vehicle',
    availability: 'Shift-ready (24/7 rotation)',
    customPersonalFields: [
      { label: 'Firearms Qualification', value: 'Duty Sidearm & Patrol Rifle (Current)' },
      { label: 'Physical Readiness', value: 'Annual Cooper Standard Passed (95th pct)' },
    ],
    summary:
      'Disciplined, POST-certified sworn police officer with 6+ years of high-volume municipal patrol, crisis de-escalation, traffic enforcement, and felony incident response. Recognized for thorough court-ready case reports, community trust building, and calm decision-making under high-stress emergencies.',
    experience: [
      {
        role: 'Police Officer — Patrol Division (District 4)',
        company: 'Metropolitan Police Department',
        location: 'Chicago, IL',
        startDate: '2021-06',
        endDate: '',
        current: true,
        highlights: [
          'Responded to 1,400+ emergency 911 dispatches including domestic disturbances, felony arrests, and multi-vehicle collisions with zero sustained complaints.',
          'Authored detailed incident, chain-of-custody, and arrest affidavits supporting a 94% prosecution acceptance rate in municipal and county court.',
          'Trained 4 probationary academy graduates as certified Field Training Officer (FTO) on constitutional procedure and defensive tactics.',
        ],
      },
      {
        role: 'Municipal Patrol Constable',
        company: 'Oakridge Municipal Police',
        location: 'Evanston, IL',
        startDate: '2019-03',
        endDate: '2021-05',
        highlights: [
          'Conducted proactive foot and vehicle patrols, lowering neighborhood property theft incidents by 19% over 18 months.',
          'Administered emergency Naloxone and trauma first aid prior to EMS arrival on 12 critical medical calls.',
        ],
      },
    ],
    education: [
      {
        degree: 'Basic Law Enforcement Academy Diploma',
        institution: 'State Police Training Institute',
        location: 'Illinois',
        startDate: '2018-09',
        endDate: '2019-02',
        honors: 'Class Squad Leader',
      },
      {
        degree: 'B.S. in Criminal Justice & Criminology',
        institution: 'State University',
        location: 'Illinois',
        startDate: '2014-09',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'Crisis Intervention & De-escalation (CIT)', level: 'Expert' },
      { name: 'Evidence Collection & Chain of Custody', level: 'Expert' },
      { name: 'Incident Reporting & Court Testimony', level: 'Expert' },
      { name: 'Emergency Vehicle Operations (EVOC)', level: 'Advanced' },
      { name: 'NCIC / RMS / CAD Systems', level: 'Advanced' },
    ],
    certifications: [
      { title: 'State POST Peace Officer Certification', subtitle: 'Law Enforcement Standards Board', date: '2019' },
      { title: 'Crisis Intervention Team (CIT) — 40 Hours', subtitle: 'National Alliance on Mental Illness', date: '2022' },
      { title: 'CPR / AED / Tactical First Aid (Stop the Bleed)', subtitle: 'American Red Cross', date: '2025' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'Spanish', level: 'Conversational (B1)' },
    ],
    references: [
      { name: 'Sgt. Elena Morales', organization: 'Metropolitan Police Department', phone: '+1 (312) 555-0140', email: 'e.morales@pd.example' },
    ],
  },
  {
    id: 'criminal_detective',
    name: 'Detective & Investigator',
    nameFr: 'Enquêteur / Police Judiciaire',
    category: 'public_safety',
    keywords: ['detective', 'investigator', 'forensics', 'police', 'criminal', 'intelligence', 'inspector'],
    requirementsSummary: 'Detective Rank · Clearance · Interrogation & Digital Forensics · Court Testimony',
    requirementsSummaryFr: 'OPJ · Habilitation · Investigation · Auditions & Procédure Pénale',
    layout: 'elegant',
    accent: 'slate',
    fontFamily: 'notosans',
    sampleName: ['Claire', 'Delacroix'],
    roleTitle: 'Criminal Investigator — Financial & Major Crimes',
    city: 'Lyon, France',
    email: 'c.delacroix@investigation.example',
    phone: '+33 6 12 48 90 11',
    licenseNumber: 'OPJ Habilitation #FR-49201',
    securityClearance: 'Secret / Judicial Clearance',
    drivingLicense: 'Category B',
    summary:
      'Methodical criminal investigator with 9 years leading complex fraud, cyber-enabled financial crime, and major-case investigations. Proven record preparing watertight judicial dossiers, conducting lawful witness interviews, and coordinating multi-agency operations.',
    experience: [
      {
        role: 'Lead Detective — Economic & Cybercrime Unit',
        company: 'Regional Judicial Police Directorate',
        location: 'Lyon',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Directed 45+ multi-jurisdictional investigations recovering €3.2M in fraudulent transfers with 92% conviction rate.',
          'Coordinated search warrants, digital evidence extraction, and forensic accounting reviews alongside prosecutors.',
        ],
      },
      {
        role: 'Investigator — General Crimes Division',
        company: 'Municipal Police Precinct',
        location: 'Marseille',
        startDate: '2017-05',
        endDate: '2020-12',
        highlights: [
          'Managed active caseload of 30+ felony files simultaneously while maintaining strict procedural compliance.',
          'Delivered expert factual testimony across 28 criminal court hearings.',
        ],
      },
    ],
    education: [
      {
        degree: 'Master in Criminal Law & Forensic Science',
        institution: 'Université Jean Moulin Lyon 3',
        location: 'Lyon',
        startDate: '2014-09',
        endDate: '2016-06',
      },
    ],
    skills: [
      { name: 'Interview & Interrogation Techniques', level: 'Expert' },
      { name: 'Open-Source Intelligence (OSINT)', level: 'Expert' },
      { name: 'Forensic Financial Tracing', level: 'Advanced' },
      { name: 'Criminal Procedure & Warrant Drafting', level: 'Expert' },
    ],
    certifications: [
      { title: 'Certified Fraud Examiner (CFE)', subtitle: 'ACFE', date: '2022' },
      { title: 'Digital Forensics First Responder', subtitle: 'National Police Academy', date: '2020' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'firefighter_emt',
    name: 'Firefighter & Paramedic',
    nameFr: 'Sapeur-Pompier & Secouriste',
    category: 'public_safety',
    keywords: ['firefighter', 'fire', 'emt', 'paramedic', 'rescue', 'pompier', 'ambulance', 'hazmat'],
    requirementsSummary: 'NFPA 1001 / EMT-P · HazMat Operations · Heavy Vehicle License · Trauma Care',
    requirementsSummaryFr: 'PSE1/PSE2 · Permis Poids Lourd · Incendie & Secours d’Urgence',
    layout: 'moderne',
    accent: 'terracotta',
    fontFamily: 'helvetica',
    sampleName: ['Jordan', 'Kowalski'],
    roleTitle: 'Career Firefighter / Paramedic (NFPA 1001 & EMT-P)',
    city: 'Denver, CO',
    email: 'j.kowalski@firerescue.example',
    phone: '+1 (303) 555-0182',
    licenseNumber: 'NREMT-P #P849201 · FF I & II',
    drivingLicense: 'Category C / CDL Class A',
    availability: '24/48 Shift Schedule Ready',
    summary:
      'Certified Firefighter II and National Registry Paramedic with 7 years of structural fire suppression, technical vehicle extrication, HazMat containment, and advanced pre-hospital life support.',
    experience: [
      {
        role: 'Firefighter / Paramedic — Engine Company 11',
        company: 'Metro Fire & Rescue District',
        location: 'Denver, CO',
        startDate: '2020-04',
        endDate: '',
        current: true,
        highlights: [
          'Responded to 2,100+ fire, rescue, and ALS medical emergencies maintaining average turnout time under 58 seconds.',
          'Operated pumper apparatus, aerial ladders, and hydraulic rescue tools during multi-alarm structural incidents.',
          'Led quarterly fire-prevention inspections and CPR workshops for 600+ local residents and schools.',
        ],
      },
    ],
    education: [
      {
        degree: 'A.A.S. in Fire Science & Emergency Medical Services',
        institution: 'Front Range Technical College',
        location: 'Denver, CO',
        startDate: '2016-09',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'Structural Fire Suppression & SCBA', level: 'Expert' },
      { name: 'Advanced Cardiac & Trauma Life Support', level: 'Expert' },
      { name: 'Hazardous Materials Operations', level: 'Advanced' },
      { name: 'Apparatus Pump Operations', level: 'Advanced' },
    ],
    certifications: [
      { title: 'NFPA 1001 Firefighter I & II', subtitle: 'IFSAC Accredited', date: '2019' },
      { title: 'NREMT Paramedic + ACLS & PALS', subtitle: 'AHA / NREMT', date: '2025' },
      { title: 'HazMat Operations & Rope Rescue I', subtitle: 'State Fire Academy', date: '2021' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'military_veteran',
    name: 'Military Officer & Operations',
    nameFr: 'Officier Militaire & Opérations',
    category: 'public_safety',
    keywords: ['military', 'army', 'navy', 'air force', 'veteran', 'defense', 'logistics', 'officer'],
    requirementsSummary: 'Security Clearance · Command & Logistics · Risk Operations · Leadership',
    requirementsSummaryFr: 'Habilitation Secret · Commandement · Logistique Opérationnelle',
    layout: 'executive',
    accent: 'olive',
    fontFamily: 'notosans',
    sampleName: ['David', 'Thornton'],
    roleTitle: 'Operations Officer & Logistics Commander (Veteran)',
    city: 'Virginia Beach, VA',
    email: 'd.thornton@opscommand.example',
    phone: '+1 (757) 555-0166',
    securityClearance: 'Top Secret / SCI (Active)',
    availability: 'Available within 30 days',
    summary:
      'Decorated military operations officer transitioning to civilian operations and security management, with 10 years leading 120-person teams, multi-million-dollar fleet readiness, and mission-critical contingency planning.',
    experience: [
      {
        role: 'Company Commander / Operations Officer',
        company: 'Joint Logistics Task Force',
        location: 'Norfolk, VA',
        startDate: '2020-07',
        endDate: '2026-08',
        highlights: [
          'Directed personnel readiness, equipment accountability ($48M inventory), and training compliance for 125 personnel.',
          'Designed cross-regional supply routing protocols cutting turnaround delays by 31% under austere conditions.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.S. in Systems Management & Leadership',
        institution: 'National Defense University',
        location: 'Virginia',
        startDate: '2012-08',
        endDate: '2016-05',
      },
    ],
    skills: [
      { name: 'Mission & Contingency Planning', level: 'Expert' },
      { name: 'Fleet & Supply Chain Readiness', level: 'Expert' },
      { name: 'Risk Assessment & Physical Security', level: 'Advanced' },
      { name: 'Cross-Functional Team Leadership', level: 'Expert' },
    ],
    certifications: [
      { title: 'Project Management Professional (PMP)', subtitle: 'PMI', date: '2025' },
      { title: 'Lean Six Sigma Green Belt', subtitle: 'ASQ', date: '2023' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'security_supervisor',
    name: 'Security & Protection Officer',
    nameFr: 'Agent & Chef de Sécurité',
    category: 'public_safety',
    keywords: ['security', 'guard', 'protection', 'cctv', 'surveillance', 'ssi', 'agent de securite'],
    requirementsSummary: 'Security License / SIA · CCTV & Access Control · First Aid · Incident Logs',
    requirementsSummaryFr: 'Carte Pro CNAPS · SSIAP · Vidéosurveillance · Premiers Secours',
    layout: 'circulaire',
    accent: 'ink',
    fontFamily: 'arial',
    sampleName: ['Samuel', 'Okafor'],
    roleTitle: 'Site Security Supervisor & Access Control Specialist',
    city: 'London, UK',
    email: 's.okafor@sitesecurity.example',
    phone: '+44 7700 900412',
    licenseNumber: 'SIA Door Supervisor & CCTV #1049-8821',
    securityClearance: 'Enhanced DBS Checked',
    drivingLicense: 'Category B',
    summary:
      'Vigilant, SIA-licensed security supervisor with 6 years safeguarding commercial headquarters, diplomatic events, and high-traffic transport hubs. Skilled in CCTV operations, access control, fire warden duties, and calm conflict resolution.',
    experience: [
      {
        role: 'Lead Security Supervisor',
        company: 'Canary Corporate Campus',
        location: 'London',
        startDate: '2021-09',
        endDate: '',
        current: true,
        highlights: [
          'Supervised 14 shift officers across 24/7 control room, visitor badging, and perimeter patrol operations.',
          'Reduced unauthorized tailgating incidents by 78% through revised reception screening and patrol checklists.',
        ],
      },
    ],
    education: [
      {
        degree: 'Level 3 Certificate in Security Operations Management',
        institution: 'UK Security Training College',
        location: 'London',
        startDate: '2019-09',
        endDate: '2020-06',
      },
    ],
    skills: [
      { name: 'CCTV Control Room & Dispatch', level: 'Expert' },
      { name: 'Conflict Management & De-escalation', level: 'Expert' },
      { name: 'Emergency Evacuation & Fire Safety', level: 'Advanced' },
      { name: 'Incident Documentation & Handover', level: 'Expert' },
    ],
    certifications: [
      { title: 'SIA Door Supervisor & Public Space CCTV', subtitle: 'Security Industry Authority', date: '2024' },
      { title: 'Emergency First Aid at Work (EFAW)', subtitle: 'St John Ambulance', date: '2025' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'lawyer_attorney',
    name: 'Lawyer / Attorney at Law',
    nameFr: 'Avocat / Juriste',
    category: 'public_safety',
    keywords: ['lawyer', 'attorney', 'legal', 'bar', 'avocat', 'juriste', 'litigation', 'corporate law'],
    requirementsSummary: 'Bar Admission No. · Juris Doctor / Master · Casework & Litigation · Publications',
    requirementsSummaryFr: 'Inscription au Barreau · CAPA / Master 2 · Contentieux & Conseil',
    layout: 'editorial',
    accent: 'burgundy',
    fontFamily: 'garamond',
    photoShape: 'hidden',
    sampleName: ['Eleanor', 'Chambers'],
    roleTitle: 'Senior Commercial Litigation & Corporate Attorney',
    city: 'New York, NY',
    email: 'e.chambers@chamberslaw.example',
    phone: '+1 (212) 555-0149',
    licenseNumber: 'NY State Bar #5412980 · SDNY Admitted',
    linkedin: 'linkedin.com/in/eleanorchambers-esq',
    summary:
      'Bar-admitted commercial litigator and corporate counsel with 8+ years advising enterprise clients on M&A transactions, regulatory compliance, contract disputes, and federal appellate briefs.',
    experience: [
      {
        role: 'Senior Associate — Commercial Litigation',
        company: 'Hargrove & Sterling LLP',
        location: 'New York, NY',
        startDate: '2021-03',
        endDate: '',
        current: true,
        highlights: [
          'First-chaired depositions, evidentiary motions, and mediation settlements exceeding $42M in aggregate disputed value.',
          'Drafted complex cross-border SaaS licensing, commercial lease, and shareholder governance agreements.',
        ],
      },
      {
        role: 'Judicial Law Clerk',
        company: 'U.S. District Court — Southern District',
        location: 'New York, NY',
        startDate: '2018-09',
        endDate: '2020-08',
        highlights: [
          'Researched statutory precedent and drafted bench memoranda for 60+ civil and commercial docket matters.',
        ],
      },
    ],
    education: [
      {
        degree: 'Juris Doctor (J.D.), Cum Laude',
        institution: 'Columbia Law School',
        location: 'New York, NY',
        startDate: '2015-09',
        endDate: '2018-05',
        honors: 'Law Review Senior Editor',
      },
    ],
    skills: [
      { name: 'Commercial Litigation & Arbitration', level: 'Expert' },
      { name: 'Contract Drafting & M&A Due Diligence', level: 'Expert' },
      { name: 'Regulatory Compliance (GDPR / SEC)', level: 'Advanced' },
      { name: 'Westlaw / LexisNexis Legal Research', level: 'Expert' },
    ],
    certifications: [
      { title: 'Admitted to Practice — New York State Bar', subtitle: 'Appellate Division, 1st Dept.', date: '2018' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'French', level: 'Professional (B2)' },
    ],
  },

  // -------------------------------------------------------------------------
  // 2. MEDICAL & HEALTHCARE (7)
  // -------------------------------------------------------------------------
  {
    id: 'medical_doctor',
    name: 'Medical Doctor / Physician',
    nameFr: 'Médecin / Docteur en Médecine',
    category: 'medical',
    keywords: ['doctor', 'physician', 'md', 'medical', 'hospital', 'clinician', 'medecin', 'resident', 'gp'],
    requirementsSummary: 'MD License No. · Board Certification · Residency · Clinical Procedures & Publications',
    requirementsSummaryFr: 'N° RPPS / Ordre · Diplôme d’État · Internat · Actes Cliniques & Publications',
    layout: 'editorial',
    accent: 'teal',
    fontFamily: 'georgia',
    photoShape: 'rounded',
    sampleName: ['Dr. Amara', 'Mensah'],
    roleTitle: 'Attending Internal Medicine Physician (MD, FACP)',
    city: 'Boston, MA',
    email: 'dr.amara.mensah@medcenter.example',
    phone: '+1 (617) 555-0198',
    licenseNumber: 'Medical License #MA-294810 · NPI 1849201442',
    customPersonalFields: [
      { label: 'Board Certification', value: 'ABIM Certified in Internal Medicine (Active)' },
      { label: 'Hospital Privileges', value: 'St. Jude Teaching Hospital — Full Inpatient' },
    ],
    summary:
      'Board-certified Internal Medicine Physician with 8+ years of acute inpatient care, complex chronic disease management, diagnostic rounding, and resident supervision across high-acuity academic medical centers.',
    experience: [
      {
        role: 'Attending Physician — Internal Medicine',
        company: 'Harborview University Medical Center',
        location: 'Boston, MA',
        startDate: '2021-07',
        endDate: '',
        current: true,
        highlights: [
          'Manage inpatient census of 16–20 complex multi-morbidity patients alongside multidisciplinary nursing, pharmacy, and specialty consult teams.',
          'Reduced 30-day heart-failure readmission rate by 17% by standardizing discharge medication reconciliation in Epic EHR.',
          'Supervise and evaluate 12 PGY-1/PGY-2 internal medicine residents and medical students during monthly teaching rotations.',
        ],
      },
      {
        role: 'Chief Resident — Internal Medicine',
        company: 'Harborview University Medical Center',
        location: 'Boston, MA',
        startDate: '2018-07',
        endDate: '2021-06',
        highlights: [
          'Completed 36 months of accredited residency training across ICU, Cardiology, Infectious Disease, and Emergency Medicine rotations.',
          'Performed ultrasound-guided central lines, lumbar punctures, and paracentesis with strict aseptic outcomes.',
        ],
      },
    ],
    education: [
      {
        degree: 'Doctor of Medicine (M.D.)',
        institution: 'Johns Hopkins School of Medicine',
        location: 'Baltimore, MD',
        startDate: '2014-08',
        endDate: '2018-05',
        honors: 'Alpha Omega Alpha Honor Society',
      },
    ],
    skills: [
      { name: 'Acute Inpatient & ICU Stabilization', level: 'Expert' },
      { name: 'Point-of-Care Ultrasound (POCUS)', level: 'Advanced' },
      { name: 'Epic EHR & Clinical Documentation', level: 'Expert' },
      { name: 'Evidence-Based Clinical Research', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Board Certified — Internal Medicine (ABIM)', subtitle: 'American Board of Internal Medicine', date: '2021' },
      { title: 'ACLS & BLS Provider (Current)', subtitle: 'American Heart Association', date: '2025' },
      { title: 'DEA Registration & Controlled Substance License', subtitle: 'Active / Unrestricted', date: '2024' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'French', level: 'Fluent (C1)' },
    ],
    extraSection: {
      title: 'Peer-Reviewed Publications',
      items: [
        {
          title: 'Early Discharge Care Pathways in Acute Decompensated Heart Failure',
          subtitle: 'Journal of Hospital Medicine · First Author',
          date: '2024',
          description: 'Multi-center retrospective cohort study of 1,840 patients demonstrating improved 30-day outcomes.',
        },
      ],
    },
    references: [
      { name: 'Dr. Robert Lin, MD', organization: 'Chair of Medicine, Harborview Medical Center', phone: '+1 (617) 555-0112', email: 'r.lin@medcenter.example' },
    ],
  },
  {
    id: 'surgeon_specialist',
    name: 'Specialist Surgeon',
    nameFr: 'Chirurgien Spécialiste',
    category: 'medical',
    keywords: ['surgeon', 'surgery', 'doctor', 'orthopedic', 'hospital', 'chirurgien', 'fellowship'],
    requirementsSummary: 'Surgical Board Cert · Fellowship · Case Volume · Operating Room Leadership',
    requirementsSummaryFr: 'DES Chirurgie · N° RPPS · Volume Opératoire · Travaux Scientifiques',
    layout: 'executive',
    accent: 'pine',
    fontFamily: 'garamond',
    sampleName: ['Dr. Henrik', 'Solberg'],
    roleTitle: 'Consultant Orthopedic & Trauma Surgeon (MD, FRCS)',
    city: 'Zurich, Switzerland',
    email: 'h.solberg@surgicalclinic.example',
    phone: '+41 44 555 01 44',
    licenseNumber: 'FMH Specialist License #CH-88412',
    customPersonalFields: [
      { label: 'Operative Volume', value: '1,200+ Primary & Revision Orthopedic Procedures' },
    ],
    summary:
      'Fellowship-trained Orthopedic & Trauma Surgeon specializing in minimally invasive arthroscopy, complex fracture fixation, and joint reconstruction with consistently low post-operative complication rates.',
    experience: [
      {
        role: 'Attending Orthopedic Surgeon',
        company: 'University Trauma & Orthopedic Center',
        location: 'Zurich',
        startDate: '2020-02',
        endDate: '',
        current: true,
        highlights: [
          'Perform 280+ annual elective and emergency trauma surgeries with a 98.6% infection-free recovery benchmark.',
          'Lead weekly multidisciplinary morbidity & mortality reviews and surgical simulation labs for 8 fellows.',
        ],
      },
    ],
    education: [
      {
        degree: 'Doctor of Medicine (Dr. med.) & Orthopedic Residency',
        institution: 'University of Zurich Faculty of Medicine',
        location: 'Zurich',
        startDate: '2011-09',
        endDate: '2019-11',
      },
    ],
    skills: [
      { name: 'Arthroscopic & Robotic-Assisted Surgery', level: 'Expert' },
      { name: 'Polytrauma Stabilization (ATLS)', level: 'Expert' },
      { name: 'Surgical Team Leadership & Safety Checklists', level: 'Expert' },
    ],
    certifications: [
      { title: 'FMH Board Certification in Orthopedic Surgery', subtitle: 'Swiss Medical Association', date: '2019' },
      { title: 'ATLS Instructor Certification', subtitle: 'American College of Surgeons', date: '2024' },
    ],
    languages: [
      { name: 'German', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'French', level: 'Professional (B2)' },
    ],
  },
  {
    id: 'registered_nurse',
    name: 'Registered Nurse (RN)',
    nameFr: 'Infirmier / Infirmière (IDE)',
    category: 'medical',
    keywords: ['nurse', 'rn', 'nursing', 'icu', 'hospital', 'infirmier', 'healthcare', 'clinical'],
    requirementsSummary: 'RN License No. · BSN · BLS / ACLS / PALS · ICU/ER Clinical Shifts & EHR',
    requirementsSummaryFr: 'DEI / N° ADELI · Soins Intensifs · Urgences · AFGSU',
    layout: 'circulaire',
    accent: 'cyan',
    fontFamily: 'lato',
    sampleName: ['Hannah', 'Patel'],
    roleTitle: 'Registered Nurse — Intensive Care & Emergency (BSN, RN, CCRN)',
    city: 'Toronto, ON',
    email: 'hannah.patel@nursing.example',
    phone: '+1 (416) 555-0133',
    licenseNumber: 'RN License #CNO-914820 (Active)',
    availability: 'Day / Night 12h Shifts',
    summary:
      'Compassionate, CCRN-certified Registered Nurse with 6 years of high-acuity ICU and Emergency Department experience managing ventilated patients, titrating vasoactive infusions, and advocating for patient and family care.',
    experience: [
      {
        role: 'Registered Nurse — Adult ICU',
        company: 'St. Michael’s Regional Hospital',
        location: 'Toronto, ON',
        startDate: '2021-04',
        endDate: '',
        current: true,
        highlights: [
          'Delivered direct bedside care to 1–2 critically ill patients per shift including CRRT, arterial lines, and mechanical ventilation.',
          'Served as Charge Nurse on night shifts coordinating 14 nurses, rapid response codes, and bed-flow admissions.',
          'Precepted 6 newly hired RN graduates on medication safety and Epic charting accuracy.',
        ],
      },
    ],
    education: [
      {
        degree: 'Bachelor of Science in Nursing (BSN)',
        institution: 'University of Toronto',
        location: 'Toronto, ON',
        startDate: '2015-09',
        endDate: '2019-06',
        honors: 'With High Distinction',
      },
    ],
    skills: [
      { name: 'Critical Care & Ventilator Management', level: 'Expert' },
      { name: 'IV Therapy, Telemetry & Code Blue Response', level: 'Expert' },
      { name: 'Epic / Meditech Electronic Health Records', level: 'Expert' },
      { name: 'Patient & Family Triage Education', level: 'Expert' },
    ],
    certifications: [
      { title: 'Critical Care Registered Nurse (CCRN)', subtitle: 'AACN', date: '2023' },
      { title: 'ACLS, PALS & BLS Provider', subtitle: 'Heart & Stroke Foundation', date: '2025' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'Hindi', level: 'Fluent' },
    ],
  },
  {
    id: 'pharmacist',
    name: 'Pharmacist (PharmD)',
    nameFr: 'Pharmacien / Pharmacienne',
    category: 'medical',
    keywords: ['pharmacist', 'pharmacy', 'pharmd', 'medication', 'pharmacien', 'clinical'],
    requirementsSummary: 'PharmD License · Dispensing & Counseling · Sterile Compounding · Immunizations',
    requirementsSummaryFr: 'Docteur en Pharmacie · N° RPPS · Délivrance · Conseil Patient',
    layout: 'swiss',
    accent: 'emerald',
    fontFamily: 'notosans',
    sampleName: ['Nadia', 'Benali'],
    roleTitle: 'Clinical & Community Pharmacist (PharmD)',
    city: 'Montreal, QC',
    email: 'n.benali@pharma.example',
    phone: '+1 (514) 555-0174',
    licenseNumber: 'Order of Pharmacists #OPQ-44821',
    summary:
      'Licensed Doctor of Pharmacy with 7 years optimizing medication therapy, preventing adverse drug interactions, managing controlled-substance inventory, and counseling 200+ patients weekly.',
    experience: [
      {
        role: 'Lead Clinical Pharmacist',
        company: 'Saint-Laurent Health Pharmacy',
        location: 'Montreal, QC',
        startDate: '2020-05',
        endDate: '',
        current: true,
        highlights: [
          'Verified 280+ daily prescriptions with 99.98% dispensing accuracy and documented 400+ clinical prescriber interventions.',
          'Launched immunization and chronic-disease medication review clinics serving 1,500+ patients annually.',
        ],
      },
    ],
    education: [
      {
        degree: 'Doctor of Pharmacy (PharmD)',
        institution: 'Université de Montréal',
        location: 'Montreal, QC',
        startDate: '2014-09',
        endDate: '2019-05',
      },
    ],
    skills: [
      { name: 'Medication Therapy Management (MTM)', level: 'Expert' },
      { name: 'Drug Interaction Screening & Toxicology', level: 'Expert' },
      { name: 'Regulatory Compliance & Narcotics Audit', level: 'Expert' },
      { name: 'Immunization Administration', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Licensed Pharmacist — Active Standing', subtitle: 'Ordre des Pharmaciens', date: '2019' },
      { title: 'Certified Immunization & Injection Provider', subtitle: 'APhA', date: '2023' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Arabic', level: 'Fluent' },
    ],
  },
  {
    id: 'dentist',
    name: 'Dentist / Dental Surgeon',
    nameFr: 'Chirurgien-Dentiste',
    category: 'medical',
    keywords: ['dentist', 'dental', 'dds', 'dmd', 'orthodontist', 'dentiste'],
    requirementsSummary: 'DDS/DMD License · Restorative & Endodontics · Digital Radiography · Chairside Care',
    requirementsSummaryFr: 'N° Ordre Dentistes · Soins Conservateurs · Prothèse & Implantologie',
    layout: 'circulaire',
    accent: 'sky',
    fontFamily: 'poppins',
    sampleName: ['Dr. Lucas', 'Moreira'],
    roleTitle: 'General & Restorative Dental Surgeon (DDS)',
    city: 'Lisbon, Portugal',
    email: 'dr.moreira@dentalcare.example',
    phone: '+351 91 555 0188',
    licenseNumber: 'Dental Council License #OMD-12490',
    summary:
      'Patient-focused Dental Surgeon with 6+ years providing preventive, restorative, endodontic, and cosmetic dentistry using CAD/CAM intraoral scanning and pain-minimizing chairside protocols.',
    experience: [
      {
        role: 'Associate Dental Surgeon',
        company: 'Avenida Dental Clinic',
        location: 'Lisbon',
        startDate: '2020-09',
        endDate: '',
        current: true,
        highlights: [
          'Treated 18–22 patients daily across composite restorations, root canals, crowns, and surgical extractions.',
          'Increased preventive hygiene recall retention from 64% to 88% through transparent digital treatment plans.',
        ],
      },
    ],
    education: [
      {
        degree: 'Integrated Master in Dental Medicine (DDS)',
        institution: 'University of Lisbon',
        location: 'Lisbon',
        startDate: '2014-09',
        endDate: '2019-07',
      },
    ],
    skills: [
      { name: 'Restorative & Cosmetic Dentistry', level: 'Expert' },
      { name: 'Endodontics & Oral Surgery', level: 'Advanced' },
      { name: 'CBCT & Intraoral 3D Scanning', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Implantology & Prosthodontics Post-Grad', subtitle: 'European Dental Institute', date: '2022' },
    ],
    languages: [
      { name: 'Portuguese', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'psychologist',
    name: 'Clinical Psychologist',
    nameFr: 'Psychologue Clinicien',
    category: 'medical',
    keywords: ['psychologist', 'therapist', 'counselor', 'mental health', 'psychologue', 'cbt'],
    requirementsSummary: 'Clinical License · CBT / Assessment · Patient Caseload · Ethical Supervision',
    requirementsSummaryFr: 'Titre Psychologue · N° ADELI · TCC & Bilans Psychologiques',
    layout: 'editorial',
    accent: 'plum',
    fontFamily: 'notoserif',
    sampleName: ['Dr. Maya', 'Sorensen'],
    roleTitle: 'Licensed Clinical Psychologist (PsyD)',
    city: 'Copenhagen',
    email: 'm.sorensen@mindclinic.example',
    phone: '+45 31 55 01 92',
    licenseNumber: 'Authorized Psychologist #DK-39021',
    summary:
      'Licensed Clinical Psychologist specializing in evidence-based CBT, trauma-informed therapy, neuropsychological testing, and multidisciplinary psychiatric collaboration for adults and adolescents.',
    experience: [
      {
        role: 'Clinical Psychologist — Outpatient Behavioral Health',
        company: 'Nordic Wellness & Therapy Center',
        location: 'Copenhagen',
        startDate: '2020-03',
        endDate: '',
        current: true,
        highlights: [
          'Conduct 24+ individual and group therapy sessions weekly using CBT, ACT, and EMDR modalities.',
          'Administer and interpret standardized cognitive and diagnostic assessments (WAIS-IV, MMPI-3).',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. & Clinical Authorization in Psychology',
        institution: 'University of Copenhagen',
        location: 'Copenhagen',
        startDate: '2014-09',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'Cognitive Behavioral Therapy (CBT / ACT)', level: 'Expert' },
      { name: 'Psychometric & Diagnostic Assessment', level: 'Expert' },
      { name: 'Crisis Risk Evaluation & Safety Planning', level: 'Expert' },
    ],
    certifications: [
      { title: 'EMDR Level II Accredited Practitioner', subtitle: 'EMDR Europe', date: '2022' },
    ],
    languages: [
      { name: 'Danish', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
  },
  {
    id: 'lab_technician',
    name: 'Medical Lab Scientist',
    nameFr: 'Technicien de Laboratoire Médical',
    category: 'medical',
    keywords: ['lab', 'laboratory', 'biomedical', 'pathology', 'technician', 'laboratoire', 'microbiology'],
    requirementsSummary: 'ASCP / Biomedical License · Hematology & PCR · ISO 15189 QC · LIS Systems',
    requirementsSummaryFr: 'DETLM · Hématologie & Biochimie · Norme ISO 15189 · Contrôle Qualité',
    layout: 'technical',
    accent: 'teal',
    fontFamily: 'notosans',
    sampleName: ['Priya', 'Natarajan'],
    roleTitle: 'Medical Laboratory Scientist (MLS, ASCP)',
    city: 'Seattle, WA',
    email: 'p.natarajan@diagnostics.example',
    phone: '+1 (206) 555-0151',
    licenseNumber: 'ASCP Certified MLS #782144',
    summary:
      'Detail-oriented Medical Laboratory Scientist with 5+ years performing high-throughput clinical chemistry, hematology, microbiology, and molecular PCR diagnostics under CAP and ISO 15189 accreditation.',
    experience: [
      {
        role: 'Clinical Laboratory Scientist II',
        company: 'Pacific Diagnostics Reference Lab',
        location: 'Seattle, WA',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Processed 450+ patient specimens per shift across automated Roche Cobas and Sysmex analyzers with 99.9% QC accuracy.',
          'Validated new multiplex respiratory PCR assay reducing result turnaround time by 2.5 hours.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.S. in Clinical Laboratory Science',
        institution: 'University of Washington',
        location: 'Seattle, WA',
        startDate: '2016-09',
        endDate: '2020-06',
      },
    ],
    skills: [
      { name: 'Hematology, Immunology & Molecular PCR', level: 'Expert' },
      { name: 'Analyzer Calibration & Westgard QC', level: 'Expert' },
      { name: 'CAP / CLIA / ISO 15189 Compliance', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Medical Laboratory Scientist (MLS)', subtitle: 'ASCP Board of Certification', date: '2020' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },

  // -------------------------------------------------------------------------
  // 3. ENGINEERING & TECH (7)
  // -------------------------------------------------------------------------
  {
    id: 'software_engineer',
    name: 'Software Engineer',
    nameFr: 'Ingénieur Logiciel / Développeur',
    category: 'engineering_tech',
    keywords: ['software', 'developer', 'engineer', 'frontend', 'backend', 'fullstack', 'react', 'python', 'coding'],
    requirementsSummary: 'Tech Stack · GitHub/Portfolio · Architecture Impact · Quantified Latency & Scale',
    requirementsSummaryFr: 'Stack Technique · GitHub · Architecture · Métriques de Performance',
    layout: 'technical',
    accent: 'cobalt',
    fontFamily: 'notosans',
    photoShape: 'hidden',
    sampleName: ['Mateo', 'Alvarez'],
    roleTitle: 'Senior Full-Stack Software Engineer',
    city: 'Berlin, Germany',
    email: 'mateo.alvarez@dev.example',
    phone: '+49 170 555 0192',
    website: 'github.com/mateoalvarez',
    linkedin: 'linkedin.com/in/mateoalvarez',
    summary:
      'Systems-minded Full-Stack Engineer with 7+ years building resilient TypeScript/React applications, distributed Node.js & Go APIs, and PostgreSQL pipelines serving 2M+ monthly active users.',
    experience: [
      {
        role: 'Senior Software Engineer',
        company: 'Kestrel Cloud Platforms',
        location: 'Berlin',
        startDate: '2022-02',
        endDate: '',
        current: true,
        highlights: [
          'Re-architected billing webhook ingestion pipeline in TypeScript & PostgreSQL, cutting p99 latency from 840ms to 95ms.',
          'Led migration to monorepo CI/CD and strict end-to-end test suites, reducing production rollbacks by 62%.',
          'Mentored 5 mid-level engineers through design reviews and architecture RFCs.',
        ],
      },
      {
        role: 'Software Engineer',
        company: 'Veridian Commerce',
        location: 'Madrid',
        startDate: '2019-06',
        endDate: '2022-01',
        highlights: [
          'Built real-time inventory sync services processing 40k events/minute with 99.98% uptime.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in Computer Science',
        institution: 'Universidad Politécnica de Madrid',
        location: 'Madrid',
        startDate: '2015-09',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'TypeScript, React, Node.js, Go', level: 'Expert' },
      { name: 'PostgreSQL, Redis, Docker, Kubernetes', level: 'Expert' },
      { name: 'REST / GraphQL API Design & AWS', level: 'Advanced' },
      { name: 'Automated Testing & CI/CD', level: 'Expert' },
    ],
    certifications: [
      { title: 'AWS Certified Solutions Architect — Associate', subtitle: 'Amazon Web Services', date: '2023' },
    ],
    languages: [
      { name: 'Spanish', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
  },
  {
    id: 'data_scientist',
    name: 'Data Scientist & ML Engineer',
    nameFr: 'Data Scientist & Ingénieur IA',
    category: 'engineering_tech',
    keywords: ['data', 'scientist', 'machine learning', 'ai', 'analytics', 'python', 'sql'],
    requirementsSummary: 'Python / SQL / ML Stack · Model Metrics · Experimentation · Publications',
    requirementsSummaryFr: 'Python / SQL / ML · Déploiement Modèles · Expérimentation A/B',
    layout: 'technical',
    accent: 'indigo',
    fontFamily: 'lato',
    sampleName: ['Lina', 'Zhou'],
    roleTitle: 'Senior Data Scientist — Forecasting & Applied ML',
    city: 'Amsterdam',
    email: 'lina.zhou@datascience.example',
    phone: '+31 6 5550 1420',
    website: 'github.com/linazhou-ml',
    summary:
      'Quantitative Data Scientist with 6 years translating raw telemetry into production forecasting, churn prediction, and pricing optimization models driving €8M+ in incremental margin.',
    experience: [
      {
        role: 'Senior Data Scientist',
        company: 'Meridian FinTech',
        location: 'Amsterdam',
        startDate: '2021-08',
        endDate: '',
        current: true,
        highlights: [
          'Deployed gradient-boosted fraud risk scoring model improving precision@top-1% by 24% while halving false declines.',
          'Partnered with product teams to design 35+ statistically rigorous A/B experiments across checkout funnels.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Statistics & Machine Learning',
        institution: 'ETH Zurich',
        location: 'Zurich',
        startDate: '2017-09',
        endDate: '2019-07',
      },
    ],
    skills: [
      { name: 'Python, PyTorch, scikit-learn, XGBoost', level: 'Expert' },
      { name: 'SQL, BigQuery, Spark, dbt', level: 'Expert' },
      { name: 'Causal Inference & A/B Experimentation', level: 'Expert' },
    ],
    certifications: [
      { title: 'Professional Machine Learning Engineer', subtitle: 'Google Cloud', date: '2024' },
    ],
    languages: [
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Mandarin', level: 'Native' },
    ],
  },
  {
    id: 'cybersecurity_analyst',
    name: 'Cybersecurity Analyst',
    nameFr: 'Analyste Cybersécurité / SOC',
    category: 'engineering_tech',
    keywords: ['cybersecurity', 'security', 'soc', 'infosec', 'pentest', 'cissp', 'network'],
    requirementsSummary: 'CISSP / Security+ · SIEM & Incident Response · Clearance · Vulnerability Audits',
    requirementsSummaryFr: 'ISO 27001 · SIEM / SOC · Réponse aux Incidents · Pentest',
    layout: 'elegant',
    accent: 'ink',
    fontFamily: 'notosans',
    sampleName: ['Tariq', 'Hassan'],
    roleTitle: 'Senior Cybersecurity & Incident Response Analyst (CISSP)',
    city: 'Frankfurt',
    email: 't.hassan@secops.example',
    phone: '+49 151 555 0177',
    licenseNumber: 'CISSP #892104 · CompTIA Security+',
    securityClearance: 'EU Restricted Cleared',
    summary:
      'CISSP-certified Security Operations Analyst with 7 years defending enterprise cloud infrastructure, investigating Tier-3 threat alerts, and running ISO 27001 / SOC 2 compliance audits.',
    experience: [
      {
        role: 'Lead Security Operations Analyst',
        company: 'RheinBank Digital Security',
        location: 'Frankfurt',
        startDate: '2021-05',
        endDate: '',
        current: true,
        highlights: [
          'Reduced mean time to contain (MTTC) high-severity alerts by 54% via automated SOAR playbooks in Splunk & CrowdStrike.',
          'Led quarterly red-team tabletop drills and remediated 120+ critical CVEs across AWS and Kubernetes clusters.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in Information Security & Networking',
        institution: 'TU Darmstadt',
        location: 'Darmstadt',
        startDate: '2015-10',
        endDate: '2019-03',
      },
    ],
    skills: [
      { name: 'SIEM (Splunk, Sentinel) & EDR Triage', level: 'Expert' },
      { name: 'Cloud Security (AWS / Azure IAM)', level: 'Expert' },
      { name: 'Penetration Testing & Threat Hunting', level: 'Advanced' },
    ],
    certifications: [
      { title: 'CISSP — Certified Information Systems Security Professional', subtitle: '(ISC)²', date: '2023' },
      { title: 'GIAC Certified Incident Handler (GCIH)', subtitle: 'SANS', date: '2021' },
    ],
    languages: [
      { name: 'German', level: 'Fluent (C1)' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
  },
  {
    id: 'civil_engineer',
    name: 'Civil & Structural Engineer',
    nameFr: 'Ingénieur Génie Civil & BTP',
    category: 'engineering_tech',
    keywords: ['civil', 'structural', 'construction', 'engineer', 'btp', 'bridge', 'autocad', 'pe'],
    requirementsSummary: 'PE / Chartered License · AutoCAD & Civil 3D · OSHA Safety · Major Projects',
    requirementsSummaryFr: 'Diplôme Ingénieur BTP · AutoCAD / Revit · Sécurité Chantier · Projets',
    layout: 'swiss',
    accent: 'slate',
    fontFamily: 'helvetica',
    sampleName: ['Daniel', 'Mensah-Bonsu'],
    roleTitle: 'Licensed Civil & Structural Engineer (PE)',
    city: 'Manchester, UK',
    email: 'd.mensah@civileng.example',
    phone: '+44 7700 900612',
    licenseNumber: 'Chartered Engineer CEng MICE #74921',
    drivingLicense: 'Category B',
    summary:
      'Chartered Civil Engineer with 8 years delivering highway bridges, commercial foundations, and municipal stormwater drainage projects on budget ($4M–$35M) under Eurocode and CDM safety regulations.',
    experience: [
      {
        role: 'Senior Structural Project Engineer',
        company: 'Balfour Infrastructure Consulting',
        location: 'Manchester',
        startDate: '2020-06',
        endDate: '',
        current: true,
        highlights: [
          'Designed reinforced concrete and steel-composite viaduct spans for a £28M regional transit corridor.',
          'Supervised on-site contractor quality inspections achieving zero lost-time safety incidents over 36 months.',
        ],
      },
    ],
    education: [
      {
        degree: 'MEng in Civil & Structural Engineering',
        institution: 'University of Manchester',
        location: 'Manchester',
        startDate: '2013-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'AutoCAD Civil 3D, Revit BIM, ETABS', level: 'Expert' },
      { name: 'Reinforced Concrete & Steel Design', level: 'Expert' },
      { name: 'Site Inspection & Cost Estimation', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Chartered Civil Engineer (CEng MICE)', subtitle: 'Institution of Civil Engineers', date: '2022' },
      { title: 'CSCS Black Card / Site Safety Manager', subtitle: 'CITB', date: '2024' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'electrical_engineer',
    name: 'Electrical Engineer',
    nameFr: 'Ingénieur Électrique / Automatismes',
    category: 'engineering_tech',
    keywords: ['electrical', 'electronics', 'plc', 'power', 'circuits', 'engineer', 'electrique'],
    requirementsSummary: 'Engineering License · PLC / SCADA / PCB · IEEE / IEC Compliance · Grid Systems',
    requirementsSummaryFr: 'Habilitation Électrique · Automatismes PLC · Normes IEC · Projets',
    layout: 'technical',
    accent: 'cobalt',
    fontFamily: 'arial',
    sampleName: ['Kenji', 'Takahashi'],
    roleTitle: 'Electrical & Power Systems Engineer',
    city: 'Munich, Germany',
    email: 'k.takahashi@powereng.example',
    phone: '+49 172 555 0143',
    licenseNumber: 'VDE Certified Electrical Engineer',
    summary:
      'Electrical Engineer with 7 years designing industrial power distribution, Siemens PLC automation, and renewable battery-storage substations complying with IEC 61850 and VDE safety standards.',
    experience: [
      {
        role: 'Senior Electrical Systems Engineer',
        company: 'Bavaria Grid & Automation GmbH',
        location: 'Munich',
        startDate: '2021-03',
        endDate: '',
        current: true,
        highlights: [
          'Engineered 20kV switchgear schematics and SCADA telemetry for 6 utility-scale solar-storage installations.',
          'Cut industrial commissioning downtime by 28% through modular PLC logic templates.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Electrical & Power Engineering',
        institution: 'Technical University of Munich',
        location: 'Munich',
        startDate: '2016-10',
        endDate: '2018-09',
      },
    ],
    skills: [
      { name: 'AutoCAD Electrical, EPLAN, MATLAB/Simulink', level: 'Expert' },
      { name: 'Siemens TIA Portal PLC & SCADA', level: 'Expert' },
      { name: 'High-Voltage Safety & IEC Standards', level: 'Advanced' },
    ],
    certifications: [
      { title: 'High-Voltage Switching Authorization', subtitle: 'TÜV Süd', date: '2023' },
    ],
    languages: [
      { name: 'Japanese', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'German', level: 'Professional (B2)' },
    ],
  },
  {
    id: 'mechanical_engineer',
    name: 'Mechanical Engineer',
    nameFr: 'Ingénieur Mécanique / Industriel',
    category: 'engineering_tech',
    keywords: ['mechanical', 'cad', 'solidworks', 'manufacturing', 'robotics', 'mecanique'],
    requirementsSummary: 'SolidWorks / FEA · GD&T & Prototyping · ISO 9001 · Manufacturing Scale',
    requirementsSummaryFr: 'SolidWorks / CATIA · Calcul EF · Industrialisation · ISO 9001',
    layout: 'swiss',
    accent: 'espresso',
    fontFamily: 'helvetica',
    sampleName: ['Sofia', 'Conti'],
    roleTitle: 'Mechanical Design & Manufacturing Engineer',
    city: 'Milan, Italy',
    email: 's.conti@mecheng.example',
    phone: '+39 340 555 0162',
    summary:
      'Mechanical Engineer with 6+ years developing precision electro-mechanical assemblies from CAD concept and thermal FEA simulation through CNC/injection-molding production.',
    experience: [
      {
        role: 'Lead Mechanical Engineer',
        company: 'Lombardia Robotics S.r.l.',
        location: 'Milan',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Redesigned actuator housing in SolidWorks & ANSYS, reducing part weight by 22% and unit BOM cost by €19.',
          'Managed supplier DFM validation and ISO 9001 first-article inspections across 14 European vendors.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Mechanical Engineering',
        institution: 'Politecnico di Milano',
        location: 'Milan',
        startDate: '2016-09',
        endDate: '2019-07',
      },
    ],
    skills: [
      { name: 'SolidWorks, CATIA V5, ANSYS FEA', level: 'Expert' },
      { name: 'GD&T (ASME Y14.5) & Tolerance Stackup', level: 'Expert' },
      { name: 'DFM, CNC Machining & Injection Molding', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Certified SolidWorks Professional (CSWP)', subtitle: 'Dassault Systèmes', date: '2021' },
    ],
    languages: [
      { name: 'Italian', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'architect',
    name: 'Licensed Architect',
    nameFr: 'Architecte DPLG / HMONP',
    category: 'engineering_tech',
    keywords: ['architect', 'architecture', 'bim', 'revit', 'urban', 'building', 'architecte'],
    requirementsSummary: 'Architect Reg. No. · Revit BIM & Rhino · Portfolio Link · Planning & Permits',
    requirementsSummaryFr: 'Inscription Ordre · Revit BIM · Permis de Construire · Portfolio',
    layout: 'elegant',
    accent: 'ink',
    fontFamily: 'poppins',
    sampleName: ['Camille', 'Laurent'],
    roleTitle: 'Registered Project Architect (HMONP / RIBA)',
    city: 'Paris, France',
    email: 'c.laurent@atelier-arch.example',
    phone: '+33 6 42 55 01 89',
    licenseNumber: 'Ordre des Architectes #089412',
    website: 'camillelaurent-arch.example',
    summary:
      'Registered Architect with 8 years leading sustainable timber-hybrid residential and cultural buildings from competition concept and municipal permitting through full site supervision.',
    experience: [
      {
        role: 'Project Architect',
        company: 'Atelier Nord Architecture',
        location: 'Paris',
        startDate: '2020-04',
        endDate: '',
        current: true,
        highlights: [
          'Delivered a 6,400 m² low-carbon timber civic library achieving E+C- and BREEAM Excellent certification.',
          'Coordinated structural, MEP, and acoustic consultants in Revit BIM across 18-month construction phases.',
        ],
      },
    ],
    education: [
      {
        degree: 'Diplôme d’État d’Architecte + HMONP',
        institution: 'ENSA Paris-Belleville',
        location: 'Paris',
        startDate: '2012-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Revit BIM, AutoCAD, Rhino 3D, V-Ray', level: 'Expert' },
      { name: 'Building Codes & Municipal Permitting', level: 'Expert' },
      { name: 'Sustainable Low-Carbon Timber Design', level: 'Advanced' },
    ],
    certifications: [
      { title: 'LEED Accredited Professional (BD+C)', subtitle: 'USGBC', date: '2022' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },

  // -------------------------------------------------------------------------
  // 4. BUSINESS, FINANCE & MANAGEMENT (6)
  // -------------------------------------------------------------------------
  {
    id: 'accountant_cpa',
    name: 'Accountant / CPA',
    nameFr: 'Comptable / Expert-Comptable',
    category: 'business_finance',
    keywords: ['accountant', 'cpa', 'audit', 'tax', 'bookkeeper', 'comptable', 'ifrs', 'gaap'],
    requirementsSummary: 'CPA / ACCA License · IFRS & GAAP · ERP / SAP · Month-End Close & Tax Audits',
    requirementsSummaryFr: 'DSCG / DEC · Normes IFRS · SAP / Sage · Clôture & Audit Fiscal',
    layout: 'executive',
    accent: 'pine',
    fontFamily: 'georgia',
    photoShape: 'hidden',
    sampleName: ['Rachel', 'Goldstein'],
    roleTitle: 'Senior Chartered Accountant & Financial Controller (CPA)',
    city: 'Toronto, ON',
    email: 'r.goldstein@accounting.example',
    phone: '+1 (416) 555-0193',
    licenseNumber: 'CPA License #ON-62940',
    summary:
      'CPA-licensed Senior Accountant with 8 years overseeing multi-entity financial reporting, statutory audits, tax compliance, and ERP automation across $120M+ revenue organizations.',
    experience: [
      {
        role: 'Senior Financial Accountant',
        company: 'Northstar Logistics Group',
        location: 'Toronto, ON',
        startDate: '2021-02',
        endDate: '',
        current: true,
        highlights: [
          'Shortened monthly close cycle from 11 business days to 5 days by automating NetSuite reconciliation workflows.',
          'Managed clean external Big-4 financial audits for 4 consecutive fiscal years with zero material weaknesses.',
        ],
      },
    ],
    education: [
      {
        degree: 'Bachelor of Commerce — Accounting & Finance',
        institution: 'McGill University',
        location: 'Montreal',
        startDate: '2014-09',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'IFRS & US GAAP Financial Reporting', level: 'Expert' },
      { name: 'NetSuite, SAP S/4HANA, QuickBooks', level: 'Expert' },
      { name: 'Corporate Tax & Internal Controls (SOX)', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Chartered Professional Accountant (CPA)', subtitle: 'CPA Ontario', date: '2020' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'financial_analyst',
    name: 'Financial & Investment Analyst',
    nameFr: 'Analyste Financier / FP&A',
    category: 'business_finance',
    keywords: ['finance', 'analyst', 'banking', 'cfa', 'fpa', 'investment', 'valuation'],
    requirementsSummary: 'CFA Charter · 3-Statement Modeling · Bloomberg & SQL · Portfolio / Deal Impact',
    requirementsSummaryFr: 'CFA · Modélisation Financière · Valorisation · Contrôle de Gestion',
    layout: 'executive',
    accent: 'cobalt',
    fontFamily: 'times',
    photoShape: 'hidden',
    sampleName: ['Julian', 'Mercer'],
    roleTitle: 'Senior FP&A & Corporate Finance Analyst (CFA)',
    city: 'London, UK',
    email: 'j.mercer@finance.example',
    phone: '+44 7700 900188',
    licenseNumber: 'CFA Charterholder #218490',
    summary:
      'CFA-certified Financial Analyst with 6 years building board-level 3-statement forecasts, DCF valuations, M&A diligence models, and unit-economics dashboards for SaaS and industrial portfolios.',
    experience: [
      {
        role: 'Senior FP&A Analyst',
        company: 'Thames Capital Holdings',
        location: 'London',
        startDate: '2021-06',
        endDate: '',
        current: true,
        highlights: [
          'Built rolling 24-month cash-flow and EBITDA model supporting a £45M credit facility refinancing.',
          'Identified £1.8M in annual vendor cost optimizations through departmental variance analysis.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Finance & Economics',
        institution: 'London School of Economics',
        location: 'London',
        startDate: '2018-09',
        endDate: '2019-09',
      },
    ],
    skills: [
      { name: 'Financial Modeling (DCF, LBO, 3-Statement)', level: 'Expert' },
      { name: 'Excel VBA, SQL, Power BI, Bloomberg', level: 'Expert' },
      { name: 'Board Reporting & Capital Allocation', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Chartered Financial Analyst (CFA)', subtitle: 'CFA Institute', date: '2022' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'project_manager',
    name: 'Project Manager (PMP)',
    nameFr: 'Chef de Projet (PMP / Agile)',
    category: 'business_finance',
    keywords: ['project manager', 'pmp', 'scrum', 'agile', 'operations', 'chef de projet', 'delivery'],
    requirementsSummary: 'PMP / Scrum Cert · Budget & Timeline KPIs · Risk Governance · Cross-Team Delivery',
    requirementsSummaryFr: 'PMP / Scrum · Pilotage Budget & Délais · Gestion des Risques',
    layout: 'circulaire',
    accent: 'cobalt',
    fontFamily: 'lato',
    sampleName: ['Olivier', 'Marchand'],
    roleTitle: 'Senior Project & Program Manager (PMP, PSM I)',
    city: 'Brussels, Belgium',
    email: 'o.marchand@pmo.example',
    phone: '+32 470 55 01 44',
    licenseNumber: 'PMP #2918442 (Active)',
    summary:
      'PMP-certified Program Manager with 9 years steering multi-country ERP rollouts and digital transformation portfolios up to €6M, consistently delivering on scope, budget, and stakeholder alignment.',
    experience: [
      {
        role: 'Senior IT & Operations Project Manager',
        company: 'EuroGrid Services',
        location: 'Brussels',
        startDate: '2020-09',
        endDate: '',
        current: true,
        highlights: [
          'Delivered a €4.2M SAP & CRM modernization across 5 European offices 3 weeks ahead of schedule and 6% under budget.',
          'Established weekly RAID risk registers and executive steering committees for 45 cross-functional team members.',
        ],
      },
    ],
    education: [
      {
        degree: 'Master in Business Engineering',
        institution: 'Solvay Brussels School',
        location: 'Brussels',
        startDate: '2012-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'Program Governance, Budgeting & RAID', level: 'Expert' },
      { name: 'Agile Scrum, Kanban & Waterfall Hybrid', level: 'Expert' },
      { name: 'Jira, MS Project, Smartsheet, Confluence', level: 'Expert' },
    ],
    certifications: [
      { title: 'Project Management Professional (PMP)', subtitle: 'PMI', date: '2021' },
      { title: 'Professional Scrum Master (PSM I)', subtitle: 'Scrum.org', date: '2020' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Dutch', level: 'Conversational (B1)' },
    ],
  },
  {
    id: 'hr_manager',
    name: 'Human Resources Manager',
    nameFr: 'Responsable Ressources Humaines',
    category: 'business_finance',
    keywords: ['hr', 'human resources', 'recruiter', 'talent', 'people', 'rh', 'payroll'],
    requirementsSummary: 'SHRM / CIPD Cert · Talent Acquisition · Labor Law & Payroll · Retention KPIs',
    requirementsSummaryFr: 'Droit Social · Recrutement · Paie & SIRH · Fidélisation',
    layout: 'moderne',
    accent: 'rose',
    fontFamily: 'poppins',
    sampleName: ['Chloe', 'Beaumont'],
    roleTitle: 'Human Resources Business Partner (SHRM-SCP)',
    city: 'Paris, France',
    email: 'c.beaumont@peopleops.example',
    phone: '+33 6 77 55 01 38',
    summary:
      'People-first HR Manager with 7+ years scaling recruiting, onboarding, compensation bands, and labor-law compliance for fast-growing teams of 80 to 400 employees.',
    experience: [
      {
        role: 'HR Business Partner',
        company: 'Lumière Health Technologies',
        location: 'Paris',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Hired 95+ technical and commercial roles while lowering average time-to-fill from 58 to 31 days.',
          'Implemented transparent career ladders and bi-annual pulse reviews lifting annual retention by 14%.',
        ],
      },
    ],
    education: [
      {
        degree: 'Master 2 in Human Resources Management',
        institution: 'Université Paris Dauphine-PSL',
        location: 'Paris',
        startDate: '2016-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Full-Cycle Talent Acquisition & Employer Brand', level: 'Expert' },
      { name: 'Employment Law, Payroll & Works Council', level: 'Expert' },
      { name: 'Workday, BambooHR, Greenhouse ATS', level: 'Advanced' },
    ],
    certifications: [
      { title: 'SHRM Senior Certified Professional', subtitle: 'SHRM', date: '2022' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'sales_executive',
    name: 'Sales & Account Executive',
    nameFr: 'Commercial / Account Executive',
    category: 'business_finance',
    keywords: ['sales', 'account executive', 'business development', 'b2b', 'commercial', 'quota'],
    requirementsSummary: 'Quota Attainment % · ARR Pipeline · Enterprise Negotiation · Salesforce CRM',
    requirementsSummaryFr: 'Atteinte Objectifs · Chiffre d’Affaires · Négociation B2B · CRM',
    layout: 'moderne',
    accent: 'cobalt',
    fontFamily: 'lato',
    sampleName: ['Ryan', 'Callahan'],
    roleTitle: 'Enterprise Account Executive — B2B SaaS',
    city: 'Austin, TX',
    email: 'r.callahan@sales.example',
    phone: '+1 (512) 555-0147',
    drivingLicense: 'Category B',
    summary:
      'Consistent top-decile Enterprise Account Executive exceeding annual quota for 5 straight years ($4.8M+ cumulative closed-won ARR) across complex multi-stakeholder B2B sales cycles.',
    experience: [
      {
        role: 'Senior Enterprise Account Executive',
        company: 'Summit Cloud Analytics',
        location: 'Austin, TX',
        startDate: '2021-04',
        endDate: '',
        current: true,
        highlights: [
          'Achieved 134% of $1.4M annual quota in FY2025, winning 14 new Fortune-1000 logos with average ACV of $118k.',
          'Built repeatable MEDDPICC discovery playbooks adopted across a 22-rep regional sales floor.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.B.A. in Marketing & Commercial Strategy',
        institution: 'University of Texas at Austin',
        location: 'Austin, TX',
        startDate: '2014-08',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'Enterprise Discovery & MEDDPICC', level: 'Expert' },
      { name: 'C-Suite Negotiation & Multi-Year Renewals', level: 'Expert' },
      { name: 'Salesforce CRM, Gong, Outreach', level: 'Expert' },
    ],
    certifications: [
      { title: 'MEDDPICC Enterprise Sales Certification', subtitle: 'MEDDICC Academy', date: '2023' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'marketing_manager',
    name: 'Marketing & Growth Manager',
    nameFr: 'Responsable Marketing & Growth',
    category: 'business_finance',
    keywords: ['marketing', 'growth', 'seo', 'brand', 'digital', 'social media', 'communication'],
    requirementsSummary: 'ROAS & Pipeline Metrics · SEO / Paid Media · Campaign Leadership · MarTech',
    requirementsSummaryFr: 'Acquisition & ROI · SEO / SEA · Stratégie de Marque · Analytics',
    layout: 'circulaire',
    accent: 'plum',
    fontFamily: 'poppins',
    sampleName: ['Ines', 'Khoury'],
    roleTitle: 'Digital Marketing & Demand Generation Manager',
    city: 'Dublin, Ireland',
    email: 'i.khoury@marketing.example',
    phone: '+353 87 555 0190',
    summary:
      'Data-driven Marketing Manager with 6+ years scaling organic SEO, paid acquisition, lifecycle email, and product launches across EMEA markets with measurable CAC payback discipline.',
    experience: [
      {
        role: 'Growth Marketing Manager',
        company: 'Verbena Commerce',
        location: 'Dublin',
        startDate: '2021-07',
        endDate: '',
        current: true,
        highlights: [
          'Managed €1.2M annual paid search & social budget delivering 3.9x blended ROAS and +118% qualified pipeline.',
          'Rebuilt technical SEO content hubs generating 140k monthly non-branded organic visits.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Digital Marketing Strategy',
        institution: 'Trinity College Dublin',
        location: 'Dublin',
        startDate: '2017-09',
        endDate: '2018-09',
      },
    ],
    skills: [
      { name: 'Paid Search, Paid Social & Attribution', level: 'Expert' },
      { name: 'Technical SEO & Conversion Rate Optimization', level: 'Expert' },
      { name: 'HubSpot, GA4, Looker Studio, Figma', level: 'Expert' },
    ],
    certifications: [
      { title: 'Google Analytics 4 & Google Ads Certified', subtitle: 'Google', date: '2025' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'French', level: 'Fluent (C1)' },
    ],
  },

  // -------------------------------------------------------------------------
  // 5. EDUCATION, RESEARCH & SOCIAL (4)
  // -------------------------------------------------------------------------
  {
    id: 'school_teacher',
    name: 'School Teacher / Educator',
    nameFr: 'Enseignant / Professeur des Écoles',
    category: 'education_social',
    keywords: ['teacher', 'educator', 'school', 'professor', 'enseignant', 'professeur', 'tutor'],
    requirementsSummary: 'Teaching License · Clearance / DBS · Curriculum Design · Student Outcomes',
    requirementsSummaryFr: 'CAPES / CRPE · Pédagogie · Gestion de Classe · Projets Éducatifs',
    layout: 'circulaire',
    accent: 'pine',
    fontFamily: 'lato',
    sampleName: ['Grace', 'Holloway'],
    roleTitle: 'Certified Secondary Mathematics & Science Teacher',
    city: 'Bristol, UK',
    email: 'g.holloway@education.example',
    phone: '+44 7700 900321',
    licenseNumber: 'Qualified Teacher Status (QTS) #1849201',
    securityClearance: 'Enhanced DBS & Safeguarding Cleared',
    summary:
      'Passionate, QTS-certified Mathematics Teacher with 7 years delivering inclusive differentiated instruction, exam preparation, and STEM enrichment for Grades 7–12.',
    experience: [
      {
        role: 'Lead Mathematics Teacher (Key Stages 3–5)',
        company: 'Clifton Academy',
        location: 'Bristol',
        startDate: '2020-09',
        endDate: '',
        current: true,
        highlights: [
          'Lifted GCSE higher-tier pass rates from 74% to 91% through targeted formative feedback and small-group clinics.',
          'Authored department-wide digital curriculum modules and mentored 3 trainee PGCE teachers.',
        ],
      },
    ],
    education: [
      {
        degree: 'PGCE Secondary Mathematics + QTS',
        institution: 'University of Bristol',
        location: 'Bristol',
        startDate: '2018-09',
        endDate: '2019-07',
      },
      {
        degree: 'B.Sc. in Mathematics (Hons)',
        institution: 'University of Leeds',
        location: 'Leeds',
        startDate: '2015-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Differentiated Curriculum & IEP Support', level: 'Expert' },
      { name: 'Classroom Management & Safeguarding', level: 'Expert' },
      { name: 'Google Classroom, Desmos & Assessment Data', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Pediatric & Workplace First Aid', subtitle: 'British Red Cross', date: '2024' },
      { title: 'Level 2 Child Safeguarding & Prevent', subtitle: 'NSPCC', date: '2025' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'academic_researcher',
    name: 'Academic Researcher / PhD',
    nameFr: 'Chercheur / Enseignant-Chercheur',
    category: 'education_social',
    keywords: ['phd', 'researcher', 'professor', 'academic', 'university', 'postdoc', 'chercheur', 'publications'],
    requirementsSummary: 'PhD & Fellowships · Peer-Reviewed Publications · Research Grants · Teaching',
    requirementsSummaryFr: 'Doctorat · Publications Comité de Lecture · Bourses · Enseignement',
    layout: 'editorial',
    accent: 'burgundy',
    fontFamily: 'garamond',
    photoShape: 'hidden',
    sampleName: ['Dr. Victor', 'Lindqvist'],
    roleTitle: 'Postdoctoral Research Fellow — Climate & Energy Systems (PhD)',
    city: 'Uppsala, Sweden',
    email: 'v.lindqvist@university.example',
    phone: '+46 70 555 0122',
    website: 'orcid.org/0000-0002-1825-0097',
    summary:
      'Environmental Systems Researcher with a PhD in Energy Engineering, 14 peer-reviewed journal articles, and €680k in competitive European Horizon grant funding.',
    experience: [
      {
        role: 'Postdoctoral Research Fellow',
        company: 'Uppsala University — Dept. of Earth Sciences',
        location: 'Uppsala',
        startDate: '2022-09',
        endDate: '',
        current: true,
        highlights: [
          'Lead principal modeling workstream for €1.8M EU Horizon consortium on Nordic grid decarbonization.',
          'Lectured graduate seminar in Quantitative Energy Modeling (45 students) and supervised 6 M.Sc. theses.',
        ],
      },
    ],
    education: [
      {
        degree: 'Ph.D. in Sustainable Energy Systems',
        institution: 'KTH Royal Institute of Technology',
        location: 'Stockholm',
        startDate: '2018-09',
        endDate: '2022-06',
      },
    ],
    skills: [
      { name: 'Statistical Modeling (Python, R, Julia)', level: 'Expert' },
      { name: 'Grant Writing & Peer Review', level: 'Expert' },
      { name: 'University Lecturing & Thesis Supervision', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Marie Skłodowska-Curie Postdoctoral Fellowship', subtitle: 'European Commission', date: '2022' },
    ],
    languages: [
      { name: 'Swedish', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
    extraSection: {
      title: 'Selected Publications & Grants',
      items: [
        {
          title: 'Grid-Scale Thermal Storage Economics Across High-Latitude Renewables',
          subtitle: 'Applied Energy (IF 11.2) · First Author',
          date: '2024',
          description: 'Demonstrated 18% reduction in winter peak balancing costs across 4 Nordic bidding zones.',
        },
      ],
    },
  },
  {
    id: 'social_worker',
    name: 'Licensed Social Worker',
    nameFr: 'Travailleur Social / Assistant Social',
    category: 'education_social',
    keywords: ['social worker', 'case manager', 'welfare', 'counseling', 'assistant social'],
    requirementsSummary: 'LCSW / DEASS License · Case Management · Crisis Intervention · Community Advocacy',
    requirementsSummaryFr: 'DEASS · Accompagnement Social · Protection Enfance · Réseau Partenaire',
    layout: 'swiss',
    accent: 'teal',
    fontFamily: 'notosans',
    sampleName: ['Amina', 'Diallo'],
    roleTitle: 'Licensed Clinical Social Worker (LCSW)',
    city: 'Ottawa, ON',
    email: 'a.diallo@communitycare.example',
    phone: '+1 (613) 555-0164',
    licenseNumber: 'Registered Social Worker #OCSWSSW-84209',
    securityClearance: 'Vulnerable Sector Check Cleared',
    drivingLicense: 'Category B',
    summary:
      'Empathetic, registered Social Worker with 6+ years coordinating family crisis intervention, housing placement, mental-health referrals, and trauma-informed case management.',
    experience: [
      {
        role: 'Family Support Social Worker',
        company: 'Capital Community Health Services',
        location: 'Ottawa',
        startDate: '2020-08',
        endDate: '',
        current: true,
        highlights: [
          'Managed active caseload of 38 vulnerable households, connecting 92% to stable housing or benefit programs within 60 days.',
          'Collaborated with hospital discharge planners, schools, and legal aid clinics on multidisciplinary care plans.',
        ],
      },
    ],
    education: [
      {
        degree: 'Master of Social Work (MSW)',
        institution: 'Carleton University',
        location: 'Ottawa',
        startDate: '2018-09',
        endDate: '2020-06',
      },
    ],
    skills: [
      { name: 'Biopsychosocial Assessment & Care Planning', level: 'Expert' },
      { name: 'Crisis De-escalation & Safeguarding', level: 'Expert' },
      { name: 'Community Resource Advocacy', level: 'Expert' },
    ],
    certifications: [
      { title: 'Mental Health First Aid & Trauma-Informed Care', subtitle: 'MHCC', date: '2024' },
    ],
    languages: [
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'French', level: 'Native' },
    ],
  },
  {
    id: 'ngo_coordinator',
    name: 'NGO & Humanitarian Lead',
    nameFr: 'Coordinateur ONG & Humanitaire',
    category: 'education_social',
    keywords: ['ngo', 'humanitarian', 'un', 'nonprofit', 'aid', 'ong', 'development', 'grant'],
    requirementsSummary: 'Donor Grants (UN/EU) · Field Logistics · M&E Frameworks · Multilingual',
    requirementsSummaryFr: 'Gestion Projets Bailleur · Terrain · Suivi-Évaluation MEAL · Langues',
    layout: 'moderne',
    accent: 'pine',
    fontFamily: 'lato',
    sampleName: ['Yusuf', 'Ibrahim'],
    roleTitle: 'Humanitarian Program & MEAL Coordinator',
    city: 'Geneva / Field-Ready',
    email: 'y.ibrahim@reliefops.example',
    phone: '+41 22 555 0171',
    availability: 'Ready for international field deployment',
    summary:
      'Humanitarian Program Coordinator with 8 years designing and evaluating WASH, education, and food-security grants funded by ECHO, USAID, and UN agencies across West & East Africa.',
    experience: [
      {
        role: 'Regional Program Coordinator',
        company: 'Global Solidarity Relief',
        location: 'Dakar & Geneva',
        startDate: '2021-02',
        endDate: '',
        current: true,
        highlights: [
          'Directed €3.6M multi-donor education & clean-water program reaching 48,000 beneficiaries across 14 districts.',
          'Maintained 100% donor audit compliance across ECHO and UNICEF financial and MEAL impact reports.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.A. in International Development & Humanitarian Action',
        institution: 'Geneva Graduate Institute',
        location: 'Geneva',
        startDate: '2016-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Grant Proposals & Donor Reporting (ECHO/UN)', level: 'Expert' },
      { name: 'MEAL Frameworks & KoboToolbox Data', level: 'Expert' },
      { name: 'Field Security & Partner Coordination', level: 'Advanced' },
    ],
    certifications: [
      { title: 'HEAT — Hostile Environment Awareness Training', subtitle: 'RedR International', date: '2024' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Arabic', level: 'Conversational (B1)' },
    ],
  },

  // -------------------------------------------------------------------------
  // 6. CREATIVE, DESIGN & MEDIA (4)
  // -------------------------------------------------------------------------
  {
    id: 'product_designer',
    name: 'Product & UX Designer',
    nameFr: 'Product Designer / UX-UI',
    category: 'creative_media',
    keywords: ['designer', 'ux', 'ui', 'product design', 'figma', 'design systems'],
    requirementsSummary: 'Portfolio URL · Design Systems · UX Research & Metrics · Figma Prototyping',
    requirementsSummaryFr: 'Portfolio · Design Systems · Recherche UX · Figma & Accessibilité',
    layout: 'swiss',
    accent: 'cobalt',
    fontFamily: 'poppins',
    sampleName: ['Clara', 'Lindholm'],
    roleTitle: 'Principal Product Designer — Design Systems & UX',
    city: 'Stockholm, Sweden',
    email: 'clara.lindholm@studio.example',
    phone: '+46 70 412 88 90',
    website: 'claralindholm.design',
    summary:
      'Product Designer with 8+ years crafting complex SaaS workflows, WCAG AA design systems, and mobile web experiences backed by continuous user research.',
    experience: [
      {
        role: 'Principal Product Designer',
        company: 'Nordisk Cloud Studio',
        location: 'Stockholm',
        startDate: '2021-05',
        endDate: '',
        current: true,
        highlights: [
          'Built a multi-brand Figma & React component library used by 40+ engineers, cutting UI build time by 46%.',
          'Redesigned workspace onboarding flow increasing 14-day activation from 41% to 69%.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.F.A. in Interaction Design',
        institution: 'Konstfack University',
        location: 'Stockholm',
        startDate: '2015-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'Figma, Design Systems & Tokens', level: 'Expert' },
      { name: 'Usability Testing & Information Architecture', level: 'Expert' },
      { name: 'HTML, CSS, Accessibility (WCAG AA)', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Certified Professional in Accessibility Core Competencies', subtitle: 'IAAP', date: '2023' },
    ],
    languages: [
      { name: 'Swedish', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
  },
  {
    id: 'graphic_designer',
    name: 'Graphic Designer & Art Director',
    nameFr: 'Graphiste / Directeur Artistique',
    category: 'creative_media',
    keywords: ['graphic', 'branding', 'illustrator', 'photoshop', 'art director', 'graphiste', 'print'],
    requirementsSummary: 'Portfolio · Brand Identity & Print · Adobe Creative Cloud · Typography',
    requirementsSummaryFr: 'Book / Portfolio · Identité Visuelle · Suite Adobe · Édition & Print',
    layout: 'elegant',
    accent: 'sand',
    fontFamily: 'poppins',
    sampleName: ['Theo', 'Kessler'],
    roleTitle: 'Senior Brand & Editorial Graphic Designer',
    city: 'Vienna, Austria',
    email: 't.kessler@atelier.example',
    phone: '+43 660 555 0144',
    website: 'theokessler.studio',
    summary:
      'Visual Designer and Art Director with 7 years shaping brand identities, packaging systems, exhibition catalogs, and digital campaigns for cultural and retail brands.',
    experience: [
      {
        role: 'Senior Graphic Designer',
        company: 'Studio Kvadrat',
        location: 'Vienna',
        startDate: '2020-10',
        endDate: '',
        current: true,
        highlights: [
          'Directed complete visual rebrands and print guidelines for 18 European consumer and hospitality clients.',
          'Managed offset pre-press production, paper stock specification, and motion social asset kits.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.A. in Graphic Design & Visual Communication',
        institution: 'University of Applied Arts Vienna',
        location: 'Vienna',
        startDate: '2015-10',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'Adobe InDesign, Illustrator, Photoshop', level: 'Expert' },
      { name: 'Brand Systems, Editorial Layout & Print', level: 'Expert' },
      { name: 'Motion Graphics (After Effects) & Figma', level: 'Advanced' },
    ],
    certifications: [],
    languages: [
      { name: 'German', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'journalist_editor',
    name: 'Journalist & Editorial Writer',
    nameFr: 'Journaliste / Rédacteur',
    category: 'creative_media',
    keywords: ['journalist', 'writer', 'editor', 'copywriter', 'media', 'press', 'journaliste'],
    requirementsSummary: 'Press Card / Clips · Investigative Reporting · SEO & Editing · Deadlines',
    requirementsSummaryFr: 'Carte de Presse · Enquête & Rédaction · Secrétariat de Rédaction',
    layout: 'editorial',
    accent: 'ink',
    fontFamily: 'georgia',
    photoShape: 'hidden',
    sampleName: ['Nora', 'Al-Mansoor'],
    roleTitle: 'Senior Business Journalist & Features Editor',
    city: 'London, UK',
    email: 'n.almansoor@press.example',
    phone: '+44 7700 900755',
    licenseNumber: 'UK Press Card Holder',
    website: 'noraalmansoor.press',
    summary:
      'Award-winning Journalist and Editor with 8 years covering European energy policy, technology markets, and long-form investigative profiles across print, digital, and audio.',
    experience: [
      {
        role: 'Senior Staff Reporter',
        company: 'The Continental Dispatch',
        location: 'London',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Published 190+ reported articles and 14 cover investigations generating 4.6M subscriber reads.',
          'Fact-checked and copy-edited daily newsroom desks under strict print and breaking-news deadlines.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.A. in Investigative Journalism',
        institution: 'City, University of London',
        location: 'London',
        startDate: '2016-09',
        endDate: '2017-09',
      },
    ],
    skills: [
      { name: 'Investigative Reporting & Source Verification', level: 'Expert' },
      { name: 'Copy Editing, AP Style & Long-Form Narrative', level: 'Expert' },
      { name: 'FOIA Requests & Data Journalism', level: 'Advanced' },
    ],
    certifications: [],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'Arabic', level: 'Fluent' },
    ],
  },
  {
    id: 'photographer_video',
    name: 'Photographer & Filmmaker',
    nameFr: 'Photographe & Vidéaste',
    category: 'creative_media',
    keywords: ['photographer', 'video', 'filmmaker', 'cameraman', 'drone', 'photographe', 'videaste'],
    requirementsSummary: 'Reel / Portfolio · Camera & Lighting Kit · Drone License · Post-Production',
    requirementsSummaryFr: 'Showreel · Matériel Photo/Vidéo · Brevet Drone · Montage & Étalonnage',
    layout: 'elegant',
    accent: 'terracotta',
    fontFamily: 'trebuchet',
    sampleName: ['Leo', 'Moreau'],
    roleTitle: 'Commercial Photographer & Documentary Videographer',
    city: 'Bordeaux, France',
    email: 'leo@moreauvisuals.example',
    phone: '+33 6 33 55 01 90',
    licenseNumber: 'EASA Drone Pilot A1/A3 & A2',
    website: 'moreauvisuals.example',
    summary:
      'Visual Storyteller with 6 years producing architectural photography, brand commercials, and documentary mini-films from pre-production lighting to DaVinci Resolve color grading.',
    experience: [
      {
        role: 'Lead Photographer & Director of Photography',
        company: 'Moreau Visual Studio',
        location: 'Bordeaux',
        startDate: '2020-01',
        endDate: '',
        current: true,
        highlights: [
          'Delivered 85+ commercial campaigns for hospitality, wine estates, and European architecture studios.',
          'Managed cinema camera packages, studio strobes, aerial drone shoots, and multi-format social deliverables.',
        ],
      },
    ],
    education: [
      {
        degree: 'Bachelor in Photography & Moving Image',
        institution: 'EFET Paris',
        location: 'Paris',
        startDate: '2016-09',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'Studio Lighting, Sony FX / Leica Systems', level: 'Expert' },
      { name: 'DaVinci Resolve, Premiere Pro, Capture One', level: 'Expert' },
      { name: 'Licensed Aerial Drone Cinematography', level: 'Advanced' },
    ],
    certifications: [
      { title: 'EASA Open & Specific Category Drone Certificate', subtitle: 'DGAC / EASA', date: '2023' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },

  // -------------------------------------------------------------------------
  // 7. TRADES, AVIATION & LOGISTICS (5)
  // -------------------------------------------------------------------------
  {
    id: 'airline_pilot',
    name: 'Commercial Airline Pilot',
    nameFr: 'Pilote de Ligne (ATPL)',
    category: 'trades_logistics',
    keywords: ['pilot', 'aviation', 'airline', 'atpl', 'captain', 'first officer', 'pilote', 'flight'],
    requirementsSummary: 'ATPL License · Flight Hours & Type Ratings · Class 1 Medical · ICAO English 6',
    requirementsSummaryFr: 'Licence ATPL · Heures de Vol & Qualifications Type · Médical Classe 1',
    layout: 'circulaire',
    accent: 'cobalt',
    fontFamily: 'helvetica',
    sampleName: ['Capt. Nathan', 'Brooks'],
    roleTitle: 'Commercial Airline Pilot — A320 Type Rated (ATPL)',
    city: 'Frankfurt / Hub-Flexible',
    email: 'n.brooks@flightdeck.example',
    phone: '+49 175 555 0130',
    licenseNumber: 'EASA ATPL(A) #DE.FCL.482910',
    securityClearance: 'Airside Airport ID & Background Cleared',
    customPersonalFields: [
      { label: 'Total Flight Time', value: '4,850 hrs (2,400 hrs PIC · 3,600 hrs Multi-Engine Jet)' },
      { label: 'Type Ratings', value: 'Airbus A320 Family (Current) · Boeing 737 NG' },
      { label: 'Medical Certificate', value: 'EASA Class 1 Medical — Unrestricted (Valid)' },
    ],
    summary:
      'Safety-focused EASA ATPL Airline Pilot with 4,850+ total flight hours across European and Middle Eastern short-to-medium haul networks, spotless safety record, and ICAO Level 6 English proficiency.',
    experience: [
      {
        role: 'Senior First Officer / Upgrade Captain — A320',
        company: 'EuroWing Regional Airlines',
        location: 'Frankfurt Hub',
        startDate: '2020-05',
        endDate: '',
        current: true,
        highlights: [
          'Operated 1,900+ commercial sectors across congested European airspace and winter alpine airfields with zero safety incidents.',
          'Assisted line training captains in CRM briefings, fuel-efficiency climb profiles, and EFB operational updates.',
        ],
      },
    ],
    education: [
      {
        degree: 'Integrated ATPL Commercial Flight Training',
        institution: 'European Flight Academy',
        location: 'Bremen',
        startDate: '2016-04',
        endDate: '2018-03',
        honors: '96% ATPL Theory Average',
      },
    ],
    skills: [
      { name: 'Airbus A320 Glass Cockpit & FMS', level: 'Expert' },
      { name: 'Crew Resource Management (CRM) & TEM', level: 'Expert' },
      { name: 'Low-Visibility Operations (CAT III)', level: 'Expert' },
    ],
    certifications: [
      { title: 'EASA ATPL(A) + IR / ME + A320 Type Rating', subtitle: 'LBA / EASA', date: '2025' },
      { title: 'ICAO Aviation English Level 6 (Expert)', subtitle: 'EASA Accredited', date: '2024' },
    ],
    languages: [
      { name: 'English', level: 'Native (ICAO 6)' },
      { name: 'German', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'commercial_driver',
    name: 'Commercial Truck / Fleet Driver',
    nameFr: 'Chauffeur Poids Lourd (SPL / CDL)',
    category: 'trades_logistics',
    keywords: ['driver', 'truck', 'cdl', 'logistics', 'delivery', 'chauffeur', 'transport', 'fleet'],
    requirementsSummary: 'CDL Class A / Permis CE · Clean Driving Record · ADR / HazMat · Tachograph',
    requirementsSummaryFr: 'Permis CE + FIMO/FCO · Carte Conducteur · ADR · Zéro Sinistre',
    layout: 'moderne',
    accent: 'slate',
    fontFamily: 'arial',
    sampleName: ['Carlos', 'Mendez'],
    roleTitle: 'Commercial Class-A Fleet & Long-Haul Driver',
    city: 'Dallas, TX',
    email: 'c.mendez@freightline.example',
    phone: '+1 (214) 555-0187',
    licenseNumber: 'CDL Class A (HazMat, Tanker & Doubles)',
    drivingLicense: 'Category C / CDL Class A',
    availability: 'Immediate — Regional or OTR',
    customPersonalFields: [
      { label: 'Safety Record', value: '620,000+ Accident-Free Miles · Clean MVR' },
      { label: 'DOT Medical Card', value: 'Current (Valid through 2027)' },
    ],
    summary:
      'Dependable CDL Class-A Commercial Driver with 8+ years and 620,000+ accident-free miles hauling refrigerated freight, intermodal containers, and HazMat loads with 99.4% on-time delivery.',
    experience: [
      {
        role: 'Lead Commercial Freight Driver',
        company: 'LoneStar Cold-Chain Logistics',
        location: 'Dallas, TX',
        startDate: '2020-02',
        endDate: '',
        current: true,
        highlights: [
          'Completed 420+ multi-stop regional and interstate runs maintaining strict ELD hours-of-service and temperature logs.',
          'Conducted daily DOT pre-trip and post-trip tractor-trailer inspections with zero roadside out-of-service violations.',
        ],
      },
    ],
    education: [
      {
        degree: 'Commercial Truck Driving Diploma (CDL-A)',
        institution: 'Texas Transportation Institute',
        location: 'Dallas, TX',
        startDate: '2017-01',
        endDate: '2017-04',
      },
    ],
    skills: [
      { name: 'Tractor-Trailer Operation & Backing', level: 'Expert' },
      { name: 'ELD Logs, DOT Compliance & Pre-Trip Safety', level: 'Expert' },
      { name: 'Reefer Monitoring, Bill of Lading & Forklift', level: 'Advanced' },
    ],
    certifications: [
      { title: 'CDL Class A with X (HazMat & Tanker) Endorsement', subtitle: 'TX DPS / TSA', date: '2024' },
      { title: 'OSHA Forklift & Pallet Jack Operator', subtitle: 'OSHA', date: '2023' },
    ],
    languages: [
      { name: 'English', level: 'Fluent' },
      { name: 'Spanish', level: 'Native' },
    ],
  },
  {
    id: 'electrician',
    name: 'Master / Journeyman Electrician',
    nameFr: 'Électricien Qualifié / Chef de Chantier',
    category: 'trades_logistics',
    keywords: ['electrician', 'electrical', 'wiring', 'journeyman', 'trade', 'electricien', 'solar'],
    requirementsSummary: 'Electrician License · NEC / Safety Cards · Commercial & Solar · Blueprint Reading',
    requirementsSummaryFr: 'Habilitation B2V/BR/BC · Lecture de Plans · Courants Forts/Faibles',
    layout: 'swiss',
    accent: 'sand',
    fontFamily: 'helvetica',
    sampleName: ['Patrick', 'Doyle'],
    roleTitle: 'Licensed Journeyman Commercial & Industrial Electrician',
    city: 'Columbus, OH',
    email: 'p.doyle@sparktrade.example',
    phone: '+1 (614) 555-0129',
    licenseNumber: 'State Journeyman Electrician #OH-EL-49102',
    drivingLicense: 'Category B',
    summary:
      'Licensed Journeyman Electrician with 9 years installing 3-phase commercial panels, conduit runs, EV chargers, backup generators, and industrial motor controls in strict NEC and OSHA 30 compliance.',
    experience: [
      {
        role: 'Lead Commercial Electrician',
        company: 'Midwest Power & Electrical Contractors',
        location: 'Columbus, OH',
        startDate: '2020-03',
        endDate: '',
        current: true,
        highlights: [
          'Wired 480V/277V distribution switchgear, fire-alarm circuits, and LED lighting controls for 12 hospital and warehouse builds.',
          'Supervised 4 apprentices on blueprint layout, lockout/tagout safety, and passing city inspections on first walkthrough.',
        ],
      },
    ],
    education: [
      {
        degree: '5-Year IBEW Electrical Apprenticeship Certificate',
        institution: 'Joint Apprenticeship & Training Committee',
        location: 'Ohio',
        startDate: '2015-08',
        endDate: '2020-02',
      },
    ],
    skills: [
      { name: '3-Phase Switchgear, Conduit & Blueprints', level: 'Expert' },
      { name: 'Troubleshooting, Multimeter & Thermal Testing', level: 'Expert' },
      { name: 'Solar PV, EV Chargers & NEC Code Compliance', level: 'Advanced' },
    ],
    certifications: [
      { title: 'OSHA 30-Hour Construction Safety & NFPA 70E', subtitle: 'OSHA / NFPA', date: '2024' },
      { title: 'Aerial Lift & Scissor Lift Operator', subtitle: 'IPAF', date: '2023' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'plumber_hvac',
    name: 'Plumber & HVAC Technician',
    nameFr: 'Plombier / Technicien Chauffagiste',
    category: 'trades_logistics',
    keywords: ['plumber', 'hvac', 'heating', 'cooling', 'pipefitter', 'plombier', 'technician'],
    requirementsSummary: 'Plumbing / EPA 608 License · Heat Pumps & Boilers · Diagnostics · Driving License',
    requirementsSummaryFr: 'CAP/BP Plomberie · Attestation Fluides · PAC & Chaudières · Permis B',
    layout: 'circulaire',
    accent: 'cyan',
    fontFamily: 'arial',
    sampleName: ['Marek', 'Nowak'],
    roleTitle: 'Licensed Plumber & Commercial HVAC Technician',
    city: 'Warsaw / EU-Mobile',
    email: 'm.nowak@thermotech.example',
    phone: '+48 501 555 014',
    licenseNumber: 'F-Gas & Thermal Installations Cert #PL-2940',
    drivingLicense: 'Category B',
    summary:
      'Certified Plumbing & HVAC Technician with 8 years installing and troubleshooting commercial heat pumps, hydronic boilers, copper/PEX piping, and refrigeration units with high first-visit fix rates.',
    experience: [
      {
        role: 'Senior HVAC & Plumbing Service Technician',
        company: 'EuroClima Mechanical Services',
        location: 'Warsaw',
        startDate: '2020-06',
        endDate: '',
        current: true,
        highlights: [
          'Serviced 30+ residential and commercial HVAC & sanitary calls weekly achieving a 93% first-visit resolution rate.',
          'Commissioned air-to-water heat pump retrofits reducing building heating consumption by 34%.',
        ],
      },
    ],
    education: [
      {
        degree: 'Diploma in Sanitary & Heating Engineering',
        institution: 'Warsaw Technical Vocational School',
        location: 'Warsaw',
        startDate: '2014-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'Heat Pumps, Chillers & Hydronic Boilers', level: 'Expert' },
      { name: 'Copper Brazing, PEX & Sanitary Pipefitting', level: 'Expert' },
      { name: 'Refrigerant Handling & Electrical Diagnostics', level: 'Advanced' },
    ],
    certifications: [
      { title: 'EU F-Gas Category I Certification', subtitle: 'UDT Certified', date: '2023' },
    ],
    languages: [
      { name: 'Polish', level: 'Native' },
      { name: 'English', level: 'Professional (B2)' },
    ],
  },
  {
    id: 'auto_mechanic',
    name: 'Automotive & Diesel Mechanic',
    nameFr: 'Mécanicien Automobile / Poids Lourds',
    category: 'trades_logistics',
    keywords: ['mechanic', 'automotive', 'diesel', 'technician', 'garage', 'mecanicien', 'ev'],
    requirementsSummary: 'ASE Master / EV Safety · OBD-II Diagnostics · Engine & Brakes · Clean License',
    requirementsSummaryFr: 'Bac Pro / BTS MAVA · Diagnostic Valise · Véhicules Hybrides/EV · Permis B',
    layout: 'moderne',
    accent: 'espresso',
    fontFamily: 'trebuchet',
    sampleName: ['Devon', 'Carter'],
    roleTitle: 'ASE Master Automotive & Hybrid/EV Technician',
    city: 'Detroit, MI',
    email: 'd.carter@autotech.example',
    phone: '+1 (313) 555-0155',
    licenseNumber: 'ASE Master Tech A1–A8 + L3 Hybrid/EV',
    drivingLicense: 'Category B',
    summary:
      'ASE Master-Certified Automotive Technician with 8+ years performing complex powertrain repairs, CAN-bus electrical diagnostics, high-voltage EV service, and fleet preventive maintenance.',
    experience: [
      {
        role: 'Master Diagnostic Technician',
        company: 'Great Lakes Motors Service Center',
        location: 'Detroit, MI',
        startDate: '2020-08',
        endDate: '',
        current: true,
        highlights: [
          'Maintained 118% billed-hour efficiency with under 1.5% comeback rate across engine, transmission, and EV repairs.',
          'Led shop transition to high-voltage EV battery diagnostics and ADAS sensor calibration.',
        ],
      },
    ],
    education: [
      {
        degree: 'Associate Degree in Automotive Technology',
        institution: 'Macomb Technical College',
        location: 'Michigan',
        startDate: '2016-09',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'OBD-II, Oscilloscope & CAN-Bus Diagnostics', level: 'Expert' },
      { name: 'Engine, Transmission, Suspension & Brakes', level: 'Expert' },
      { name: 'High-Voltage Hybrid & EV Safety Systems', level: 'Advanced' },
    ],
    certifications: [
      { title: 'ASE Master Automobile & L3 Light-Duty Hybrid/EV', subtitle: 'NIASE', date: '2024' },
      { title: 'EPA Section 609 Mobile A/C Certification', subtitle: 'MACS', date: '2022' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },

  // -------------------------------------------------------------------------
  // 8. HOSPITALITY, RETAIL & EARLY CAREER (3)
  // -------------------------------------------------------------------------
  {
    id: 'executive_chef',
    name: 'Executive Chef / Culinary',
    nameFr: 'Chef de Cuisine / Restauration',
    category: 'hospitality_entry',
    keywords: ['chef', 'cook', 'culinary', 'kitchen', 'restaurant', 'cuisine', 'pastry', 'haccp'],
    requirementsSummary: 'Food Safety / HACCP · Menu & Food-Cost % · Brigade Leadership · Fine Dining',
    requirementsSummaryFr: 'Normes HACCP · Gestion Ratios & Coût Matière · Management Brigade',
    layout: 'moderne',
    accent: 'burgundy',
    fontFamily: 'georgia',
    sampleName: ['Julien', 'Mercier'],
    roleTitle: 'Executive Head Chef — Contemporary Seasonal Cuisine',
    city: 'Lyon, France',
    email: 'j.mercier@bistrot.example',
    phone: '+33 6 58 55 01 77',
    licenseNumber: 'HACCP Food Hygiene Certified',
    summary:
      'Creative, cost-disciplined Executive Chef with 10+ years leading 14-person kitchen brigades, designing seasonal tasting menus, sourcing local producers, and maintaining a 26% food-cost target.',
    experience: [
      {
        role: 'Executive Head Chef',
        company: 'Maison Verre (90-Cover Fine Bistro)',
        location: 'Lyon',
        startDate: '2021-04',
        endDate: '',
        current: true,
        highlights: [
          'Directed daily lunch & dinner service for 160+ covers while earning Michelin Bib Gourmand recognition.',
          'Reduced kitchen food waste by 24% through nose-to-tail prep schedules and tight supplier ordering.',
        ],
      },
    ],
    education: [
      {
        degree: 'Diploma in Culinary Arts & Restaurant Management',
        institution: 'Institut Lyfe (Paul Bocuse)',
        location: 'Lyon',
        startDate: '2013-09',
        endDate: '2016-06',
      },
    ],
    skills: [
      { name: 'Seasonal Menu R&D & Plating Execution', level: 'Expert' },
      { name: 'Food Cost Control, Inventory & Purchasing', level: 'Expert' },
      { name: 'HACCP Food Safety & Allergen Protocols', level: 'Expert' },
    ],
    certifications: [
      { title: 'HACCP Food Hygiene & Safety Level 3', subtitle: 'UMIH Formation', date: '2024' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'hotel_manager',
    name: 'Hotel & Hospitality Manager',
    nameFr: 'Directeur d’Hôtel / Hôtellerie',
    category: 'hospitality_entry',
    keywords: ['hotel', 'hospitality', 'front desk', 'tourism', 'guest', 'hotellerie', 'restaurant manager'],
    requirementsSummary: 'RevPAR & Guest Score KPIs · Opera PMS · Multilingual · 24/7 Operations',
    requirementsSummaryFr: 'RevPAR & Satisfaction Client · Opera PMS · Langues · Management',
    layout: 'elegant',
    accent: 'sand',
    fontFamily: 'garamond',
    sampleName: ['Elena', 'Vasilieva'],
    roleTitle: 'Hotel Operations & Guest Experience Manager',
    city: 'Nice, France',
    email: 'e.vasilieva@grandhotel.example',
    phone: '+33 6 44 55 01 65',
    summary:
      'Hospitality Operations Manager with 8+ years leading 4- and 5-star boutique hotels across front office, housekeeping, F&B events, and yield management with 9.4/10 guest review scores.',
    experience: [
      {
        role: 'Operations Manager',
        company: 'Hôtel Belvédère Côte d’Azur (110 Keys)',
        location: 'Nice',
        startDate: '2021-03',
        endDate: '',
        current: true,
        highlights: [
          'Increased annual RevPAR by 19% through dynamic seasonal pricing and corporate conference packages.',
          'Managed 42 staff across reception, concierge, and housekeeping maintaining top-3 TripAdvisor city ranking.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in International Hospitality Management',
        institution: 'EHL Hospitality Business School',
        location: 'Lausanne',
        startDate: '2014-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Opera PMS, Revenue & Yield Management', level: 'Expert' },
      { name: 'VIP Guest Relations & Event Banqueting', level: 'Expert' },
      { name: 'Department Budgeting & Staff Scheduling', level: 'Expert' },
    ],
    certifications: [],
    languages: [
      { name: 'French', level: 'Fluent (C2)' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Italian', level: 'Conversational (B2)' },
    ],
  },
  {
    id: 'graduate_intern',
    name: 'Student & Fresh Graduate',
    nameFr: 'Étudiant / Jeune Diplômé',
    category: 'hospitality_entry',
    keywords: ['student', 'graduate', 'intern', 'internship', 'entry level', 'etudiant', 'stage', 'junior'],
    requirementsSummary: 'Education First · Internships & Projects · Leadership Activities · Languages',
    requirementsSummaryFr: 'Formation en Avant · Stages & Projets · Vie Associative · Langues',
    layout: 'circulaire',
    accent: 'sky',
    fontFamily: 'poppins',
    sampleName: ['Samira', 'Toure'],
    roleTitle: 'Business & Data Analytics Graduate — Seeking Junior Role',
    city: 'Paris, France',
    email: 'samira.toure@campus.example',
    phone: '+33 6 88 55 01 24',
    availability: 'Available immediately (Full-time)',
    summary:
      'Honors Business & Data Analytics graduate combining strong quantitative coursework, two impactful corporate internships, and student-association project leadership.',
    experience: [
      {
        role: 'Junior Business Analyst Intern',
        company: 'Solaire Retail Group',
        location: 'Paris',
        startDate: '2025-04',
        endDate: '2025-10',
        highlights: [
          'Automated weekly store sales KPI dashboards in Excel & Power BI, saving regional managers 6 hours per week.',
          'Presented customer retention analysis to leadership supporting a Q4 loyalty campaign.',
        ],
      },
    ],
    education: [
      {
        degree: 'M.Sc. in Management & Business Analytics',
        institution: 'ESSEC Business School',
        location: 'Cergy / Paris',
        startDate: '2023-09',
        endDate: '2025-11',
        honors: 'Dean’s List (Top 10%)',
      },
    ],
    skills: [
      { name: 'Excel (Pivot, XLOOKUP), SQL, Power BI', level: 'Advanced' },
      { name: 'Market Research & Financial Analysis', level: 'Advanced' },
      { name: 'Presentation & Stakeholder Communication', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Microsoft Power BI Data Analyst Associate', subtitle: 'Microsoft', date: '2025' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1 — TOEIC 965)' },
    ],
  },
];

// Additional 12 high-demand professions appended cleanly to bring the catalog to 42 complete templates!
const EXTRA_PROFESSION_TEMPLATES: ProfessionTemplatePreset[] = [
  {
    id: 'pharmacist_tech',
    name: 'Paramedic / Ambulance EMT',
    nameFr: 'Ambulancier / Secouriste d’Urgence',
    category: 'medical',
    keywords: ['ambulance', 'emt', 'paramedic', 'emergency', 'ambulancier', 'first responder'],
    requirementsSummary: 'EMT / DEA Diploma · Emergency Driving · Patient Transfer · Trauma Care',
    requirementsSummaryFr: 'DEA Ambulancier · Permis B + Préfectoral · AFGSU 2 · Urgences',
    layout: 'moderne',
    accent: 'cobalt',
    fontFamily: 'helvetica',
    sampleName: ['Lucas', 'Gauthier'],
    roleTitle: 'Certified Ambulance Paramedic / Emergency Medical Technician',
    city: 'Toulouse, France',
    email: 'l.gauthier@ems.example',
    phone: '+33 6 22 55 01 41',
    licenseNumber: 'DEA Ambulance Diploma #31-8402',
    drivingLicense: 'EVOC / Emergency Vehicle',
    summary:
      'State-certified Ambulance Technician with 5+ years of emergency medical transport, trauma stabilization, patient monitoring, and SAMU dispatch coordination.',
    experience: [
      {
        role: 'Emergency Ambulance Technician',
        company: 'Occitanie Urgences Transport',
        location: 'Toulouse',
        startDate: '2021-03',
        endDate: '',
        current: true,
        highlights: [
          'Completed 1,800+ emergency and inter-hospital patient transfers maintaining strict oxygen, defibrillator, and hygiene checks.',
          'Delivered calm reassurance and vital-sign handovers directly to ER triage physicians.',
        ],
      },
    ],
    education: [
      {
        degree: 'Diplôme d’État d’Ambulancier (DEA)',
        institution: 'IFA Toulouse',
        location: 'Toulouse',
        startDate: '2020-01',
        endDate: '2020-09',
      },
    ],
    skills: [
      { name: 'Emergency Triage & Vital Signs Monitoring', level: 'Expert' },
      { name: 'Safe Patient Handling & Immobilization', level: 'Expert' },
      { name: 'Emergency Vehicle Navigation', level: 'Expert' },
    ],
    certifications: [
      { title: 'AFGSU Level 2 — Emergency Care', subtitle: 'CESU 31', date: '2024' },
    ],
    languages: [{ name: 'French', level: 'Native' }],
  },
  {
    id: 'veterinarian',
    name: 'Veterinarian (DVM)',
    nameFr: 'Vétérinaire (Dr. Vét.)',
    category: 'medical',
    keywords: ['veterinarian', 'vet', 'animal', 'dvm', 'veterinaire', 'clinic'],
    requirementsSummary: 'DVM License No. · Soft-Tissue Surgery · Diagnostic Imaging · Clinic Care',
    requirementsSummaryFr: 'N° Ordre Vétérinaires · Chirurgie · Imagerie · Médecine Interne',
    layout: 'circulaire',
    accent: 'emerald',
    fontFamily: 'lato',
    sampleName: ['Dr. Sophie', 'Bauer'],
    roleTitle: 'Small Animal Veterinarian & Surgeon (DVM)',
    city: 'Zurich, Switzerland',
    email: 's.bauer@vetclinic.example',
    phone: '+41 79 555 0134',
    licenseNumber: 'Veterinary License #CH-VET-4910',
    summary:
      'Licensed Veterinarian with 6 years of small-animal internal medicine, soft-tissue surgery, ultrasonography, and emergency triage in busy multi-doctor hospitals.',
    experience: [
      {
        role: 'Associate Veterinarian',
        company: 'Limmat Small Animal Hospital',
        location: 'Zurich',
        startDate: '2020-07',
        endDate: '',
        current: true,
        highlights: [
          'Managed 20+ daily clinical consultations, dental procedures, and routine/emergency surgeries.',
          'Mentored 4 veterinary technicians on anesthesia monitoring and sterile recovery protocols.',
        ],
      },
    ],
    education: [
      {
        degree: 'Doctor of Veterinary Medicine (DVM)',
        institution: 'University of Zurich — Vetsuisse',
        location: 'Zurich',
        startDate: '2014-09',
        endDate: '2019-10',
      },
    ],
    skills: [
      { name: 'Small Animal Surgery & Anesthesia', level: 'Expert' },
      { name: 'Digital Radiography & Abdominal Ultrasound', level: 'Advanced' },
      { name: 'Emergency Triage & Client Communication', level: 'Expert' },
    ],
    certifications: [
      { title: 'Small Animal Emergency & Critical Care Cert', subtitle: 'ESAVS', date: '2023' },
    ],
    languages: [
      { name: 'German', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'paralegal_clerk',
    name: 'Paralegal & Legal Assistant',
    nameFr: 'Assistant Juridique / Paralegal',
    category: 'public_safety',
    keywords: ['paralegal', 'legal assistant', 'law clerk', 'court', 'juridique', 'contracts'],
    requirementsSummary: 'Paralegal Cert · E-Discovery & Filings · Contract Review · Court Deadlines',
    requirementsSummaryFr: 'Licence Droit · Rédaction Actes · Veille Juridique · Procédures',
    layout: 'editorial',
    accent: 'slate',
    fontFamily: 'times',
    sampleName: ['Melissa', 'Grant'],
    roleTitle: 'Senior Corporate & Litigation Paralegal',
    city: 'Boston, MA',
    email: 'm.grant@legalops.example',
    phone: '+1 (617) 555-0128',
    licenseNumber: 'NALA Certified Paralegal (CP)',
    summary:
      'Detail-oriented Certified Paralegal with 6+ years supporting trial attorneys with electronic court filings, Relativity e-discovery review, entity formations, and strict docket management.',
    experience: [
      {
        role: 'Senior Litigation Paralegal',
        company: 'Beacon Street Law Group',
        location: 'Boston, MA',
        startDate: '2020-11',
        endDate: '',
        current: true,
        highlights: [
          'Prepared trial binders, exhibit indices, and PACER federal filings across 35+ commercial litigation matters.',
          'Streamlined contract-tracking templates reducing attorney review turnaround by 30%.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.A. in Legal Studies + ABA Paralegal Certificate',
        institution: 'Boston University',
        location: 'Boston, MA',
        startDate: '2015-09',
        endDate: '2019-05',
      },
    ],
    skills: [
      { name: 'PACER / ECF Filings & Docket Calendaring', level: 'Expert' },
      { name: 'Relativity e-Discovery & Legal Research', level: 'Expert' },
      { name: 'Corporate Minutes & Contract Redlining', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Certified Paralegal (CP)', subtitle: 'NALA', date: '2021' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'devops_cloud',
    name: 'DevOps & Cloud Engineer',
    nameFr: 'Ingénieur DevOps / Cloud SRE',
    category: 'engineering_tech',
    keywords: ['devops', 'sre', 'cloud', 'aws', 'kubernetes', 'terraform', 'linux', 'sysadmin'],
    requirementsSummary: 'AWS / GCP / K8s · Terraform IaC · Uptime SLA · CI/CD Automation',
    requirementsSummaryFr: 'AWS / GCP / Kubernetes · Terraform · Disponibilité SRE · CI/CD',
    layout: 'technical',
    accent: 'cyan',
    fontFamily: 'courier',
    photoShape: 'hidden',
    sampleName: ['Viktor', 'Petrov'],
    roleTitle: 'Senior Cloud Infrastructure & SRE Engineer',
    city: 'Prague, Czechia',
    email: 'v.petrov@cloudops.example',
    phone: '+420 602 555 019',
    website: 'github.com/vpetrov-sre',
    summary:
      'Site Reliability & DevOps Engineer with 7 years automating multi-region Kubernetes clusters, Terraform infrastructure-as-code, and observability stacks maintaining 99.99% SLA.',
    experience: [
      {
        role: 'Senior Site Reliability Engineer',
        company: 'Vltava FinTech Cloud',
        location: 'Prague',
        startDate: '2021-04',
        endDate: '',
        current: true,
        highlights: [
          'Managed 18 production EKS Kubernetes clusters with Terraform & ArgoCD supporting 120+ microservices.',
          'Cut monthly AWS compute spend by 34% ($240k/yr) via Spot-instance rightsizing and autoscaling policies.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in Informatics & Computer Networks',
        institution: 'Czech Technical University',
        location: 'Prague',
        startDate: '2015-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Kubernetes, Docker, Terraform, Ansible', level: 'Expert' },
      { name: 'AWS, GCP, Linux Administration, Bash', level: 'Expert' },
      { name: 'Prometheus, Grafana, Datadog, GitHub Actions', level: 'Expert' },
    ],
    certifications: [
      { title: 'Certified Kubernetes Administrator (CKA)', subtitle: 'CNCF', date: '2023' },
    ],
    languages: [
      { name: 'Czech', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
    ],
  },
  {
    id: 'real_estate_agent',
    name: 'Real Estate Agent / Broker',
    nameFr: 'Agent Immobilier / Négociateur',
    category: 'business_finance',
    keywords: ['real estate', 'realtor', 'broker', 'property', 'immobilier', 'housing'],
    requirementsSummary: 'Broker License No. · Closed Sales Volume · Market Valuation · Client Portfolio',
    requirementsSummaryFr: 'Carte Pro T · Volume de Ventes · Estimation · Mandats Exclusifs',
    layout: 'elegant',
    accent: 'espresso',
    fontFamily: 'georgia',
    sampleName: ['Isabelle', 'Fontaine'],
    roleTitle: 'Licensed Residential & Commercial Real Estate Advisor',
    city: 'Bordeaux, France',
    email: 'i.fontaine@immo.example',
    phone: '+33 6 71 55 01 33',
    licenseNumber: 'Real Estate Card CPI #3301-2021-00491',
    drivingLicense: 'Category B',
    summary:
      'Top-performing Licensed Real Estate Advisor with €38M+ in closed residential and investment property transactions over 6 years, specializing in exclusive mandates and high-touch buyer representation.',
    experience: [
      {
        role: 'Senior Property Negotiator',
        company: 'Maisons & Pierre Immobilier',
        location: 'Bordeaux',
        startDate: '2020-05',
        endDate: '',
        current: true,
        highlights: [
          'Closed 64 property sales totaling €38.4M with an average sale-to-listing price ratio of 97.5%.',
          'Built referral network driving 60% of annual exclusive listings without paid lead acquisition.',
        ],
      },
    ],
    education: [
      {
        degree: 'BTS Professions Immobilières',
        institution: 'ESPI Bordeaux',
        location: 'Bordeaux',
        startDate: '2016-09',
        endDate: '2018-06',
      },
    ],
    skills: [
      { name: 'Property Valuation & Comparative Market Analysis', level: 'Expert' },
      { name: 'Contract Negotiation & Notarial Closing', level: 'Expert' },
      { name: 'CRM Lead Nurturing & Staging Marketing', level: 'Advanced' },
    ],
    certifications: [
      { title: 'ALUR Continuing Real Estate Legal Training', subtitle: 'FNAIM', date: '2025' },
    ],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'executive_assistant',
    name: 'Executive & Admin Assistant',
    nameFr: 'Assistant de Direction / Office Manager',
    category: 'business_finance',
    keywords: ['assistant', 'admin', 'office manager', 'secretary', 'receptionist', 'secretaire', 'executive assistant'],
    requirementsSummary: 'C-Suite Calendar & Travel · Board Minutes · Office Ops · MS Office / Workspace',
    requirementsSummaryFr: 'Agenda Direction · Comptes-Rendus · Voyages · Pack Office & SIRH',
    layout: 'circulaire',
    accent: 'slate',
    fontFamily: 'calibri',
    sampleName: ['Laura', 'Vandenberg'],
    roleTitle: 'Executive Assistant & Office Operations Manager',
    city: 'Antwerp, Belgium',
    email: 'l.vandenberg@execsupport.example',
    phone: '+32 478 55 01 92',
    summary:
      'Discreet, proactive Executive Assistant with 8 years supporting C-level executives across complex international calendars, board pack preparation, event logistics, and 60-person office operations.',
    experience: [
      {
        role: 'Executive Assistant to CEO & CFO',
        company: 'Scheldt Maritime Partners',
        location: 'Antwerp',
        startDate: '2020-09',
        endDate: '',
        current: true,
        highlights: [
          'Coordinated global travel, quarterly board decks, and confidential minutes across 4 time zones.',
          'Negotiated office vendor & travel contracts saving €34k annually.',
        ],
      },
    ],
    education: [
      {
        degree: 'Bachelor in Office Management & Languages',
        institution: 'KdG University of Applied Sciences',
        location: 'Antwerp',
        startDate: '2014-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'C-Level Scheduling, Travel & Board Packs', level: 'Expert' },
      { name: 'Microsoft 365, Google Workspace, Notion', level: 'Expert' },
      { name: 'Vendor Budgeting & Event Coordination', level: 'Advanced' },
    ],
    certifications: [],
    languages: [
      { name: 'Dutch', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'French', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'supply_chain_logistics',
    name: 'Supply Chain & Warehouse Manager',
    nameFr: 'Responsable Logistique & Supply Chain',
    category: 'trades_logistics',
    keywords: ['supply chain', 'warehouse', 'logistics', 'inventory', 'procurement', 'logistique', 'entrepot'],
    requirementsSummary: 'SAP / WMS Systems · Inventory Accuracy % · Fleet & Forklift Safety · Lean',
    requirementsSummaryFr: 'SAP / WMS · Fiabilité Stocks · Transport · Management Entrepôt',
    layout: 'swiss',
    accent: 'cobalt',
    fontFamily: 'notosans',
    sampleName: ['Kwame', 'Asante'],
    roleTitle: 'Warehouse & Regional Supply Chain Manager',
    city: 'Rotterdam, Netherlands',
    email: 'k.asante@supplyops.example',
    phone: '+31 6 5550 1833',
    drivingLicense: 'Category B',
    summary:
      'Operations-focused Supply Chain Manager with 9 years leading 45-person distribution hubs, SAP WMS inventory control (99.7% accuracy), customs clearance, and carrier contract negotiation.',
    experience: [
      {
        role: 'Distribution Center Manager',
        company: 'EuroPort Fulfillment BV',
        location: 'Rotterdam',
        startDate: '2020-04',
        endDate: '',
        current: true,
        highlights: [
          'Directed 18,000 m² warehouse processing 4,500 daily B2B & e-commerce dispatches with 99.3% on-time fulfillment.',
          'Cut picking errors by 44% after deploying barcode RF scanning and ABC slotting optimization.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in Logistics & Supply Chain Management',
        institution: 'Rotterdam University of Applied Sciences',
        location: 'Rotterdam',
        startDate: '2013-09',
        endDate: '2017-06',
      },
    ],
    skills: [
      { name: 'SAP EWM / WMS & Inventory Forecasting', level: 'Expert' },
      { name: 'Carrier Negotiation & Customs Incoterms', level: 'Expert' },
      { name: 'Warehouse Health, Safety & 5S Lean', level: 'Expert' },
    ],
    certifications: [
      { title: 'APICS Certified Supply Chain Professional (CSCP)', subtitle: 'ASCM', date: '2022' },
    ],
    languages: [
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'Dutch', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'carpenter_construction',
    name: 'Carpenter & Construction Foreman',
    nameFr: 'Menuisier / Chef d’Équipe Bâtiment',
    category: 'trades_logistics',
    keywords: ['carpenter', 'construction', 'builder', 'foreman', 'site', 'menuisier', 'chantier', 'macon'],
    requirementsSummary: 'Trade Ticket · OSHA / Safety Card · Blueprints & Crew Lead · Own Tools & License',
    requirementsSummaryFr: 'CAP/BP Menuiserie · Chef de Chantier · Lecture Plans · Permis B',
    layout: 'moderne',
    accent: 'olive',
    fontFamily: 'trebuchet',
    sampleName: ['Liam', 'O’Connor'],
    roleTitle: 'Site Foreman & Finish Carpenter',
    city: 'Cork, Ireland',
    email: 'l.oconnor@craftbuild.example',
    phone: '+353 86 555 0172',
    licenseNumber: 'Safe Pass & Red Seal Carpenter',
    drivingLicense: 'Category B',
    summary:
      'Skilled Finish Carpenter and Site Foreman with 11 years leading residential renovations, structural timber framing, bespoke cabinetry, and subcontractor coordination.',
    experience: [
      {
        role: 'Lead Site Foreman & Carpenter',
        company: 'Munster Heritage Builders',
        location: 'Cork',
        startDate: '2019-05',
        endDate: '',
        current: true,
        highlights: [
          'Supervised 10-person trade crews delivering 24 custom homes and commercial fit-outs on schedule.',
          'Interpreted architectural plans, ordered lumber take-offs, and maintained spotless site safety inspections.',
        ],
      },
    ],
    education: [
      {
        degree: 'National Craft Certificate in Carpentry & Joinery',
        institution: 'SOLAS Apprenticeship',
        location: 'Ireland',
        startDate: '2012-09',
        endDate: '2016-06',
      },
    ],
    skills: [
      { name: 'Structural Framing & Architectural Joinery', level: 'Expert' },
      { name: 'Blueprint Reading & Material Take-Offs', level: 'Expert' },
      { name: 'Crew Supervision & Site Safety Compliance', level: 'Expert' },
    ],
    certifications: [
      { title: 'Safe Pass + Working at Heights & Manual Handling', subtitle: 'SOLAS', date: '2024' },
    ],
    languages: [{ name: 'English', level: 'Native' }],
  },
  {
    id: 'customer_support',
    name: 'Customer Support & Success',
    nameFr: 'Conseiller Client / Customer Success',
    category: 'hospitality_entry',
    keywords: ['customer support', 'customer service', 'call center', 'helpdesk', 'support', 'client', 'teleconseiller'],
    requirementsSummary: 'CSAT % & Resolution Speed · Zendesk / CRM · Bilingual · Escalation Care',
    requirementsSummaryFr: 'Taux Satisfaction CSAT · Zendesk / CRM · Gestion Réclamations · Langues',
    layout: 'circulaire',
    accent: 'teal',
    fontFamily: 'notosans',
    sampleName: ['Fatou', 'Ndiaye'],
    roleTitle: 'Senior Customer Support & Retention Specialist',
    city: 'Lyon / Remote',
    email: 'f.ndiaye@supportdesk.example',
    phone: '+33 6 91 55 01 48',
    availability: 'Immediate — Hybrid or Remote',
    summary:
      'Empathetic, bilingual Customer Support Specialist with 5 years resolving 70+ daily phone, chat, and email inquiries with a 96.8% CSAT rating and strong technical troubleshooting instincts.',
    experience: [
      {
        role: 'Senior Customer Support Advisor',
        company: 'ClearPay Digital Services',
        location: 'Lyon',
        startDate: '2021-06',
        endDate: '',
        current: true,
        highlights: [
          'Maintained 96.8% CSAT and 89% first-contact resolution rate across billing, onboarding, and technical tickets in Zendesk.',
          'Authored 40+ Help Center guides reducing repetitive inbound ticket volume by 22%.',
        ],
      },
    ],
    education: [
      {
        degree: 'BTS Négociation et Digitalisation de la Relation Client',
        institution: 'Lycée Juliette Récamier',
        location: 'Lyon',
        startDate: '2018-09',
        endDate: '2020-06',
      },
    ],
    skills: [
      { name: 'Zendesk, Intercom, Salesforce Service Cloud', level: 'Expert' },
      { name: 'De-escalation, Retention & Billing Resolution', level: 'Expert' },
      { name: 'Knowledge-Base Documentation', level: 'Advanced' },
    ],
    certifications: [],
    languages: [
      { name: 'French', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'retail_store_manager',
    name: 'Retail Store Manager',
    nameFr: 'Responsable de Magasin / Vente',
    category: 'hospitality_entry',
    keywords: ['retail', 'store manager', 'cashier', 'shop', 'merchandising', 'magasin', 'vendeur'],
    requirementsSummary: 'Store Revenue KPIs · Team Scheduling · POS & Shrinkage Control · Merchandising',
    requirementsSummaryFr: 'Objectifs CA · Management Équipe · Caisse & Stocks · Merchandising',
    layout: 'moderne',
    accent: 'rose',
    fontFamily: 'poppins',
    sampleName: ['Hannah', 'Lindner'],
    roleTitle: 'Retail Store Manager & Visual Merchandising Lead',
    city: 'Hamburg, Germany',
    email: 'h.lindner@retail.example',
    phone: '+49 176 555 0183',
    summary:
      'Energetic Retail Store Manager with 7 years running €3.2M flagship boutiques, coaching 18 sales associates, optimizing visual displays, and cutting inventory shrinkage under 0.6%.',
    experience: [
      {
        role: 'Store Manager',
        company: 'Nordic Apparel Flagship',
        location: 'Hamburg',
        startDate: '2020-10',
        endDate: '',
        current: true,
        highlights: [
          'Grew year-over-year store revenue by 16% and raised average basket value by €14 through consultative styling.',
          'Managed weekly shift rosters, POS cash reconciliation, and seasonal floor resets.',
        ],
      },
    ],
    education: [
      {
        degree: 'Diploma in Retail Management & Commerce',
        institution: 'Hamburg Chamber of Commerce (IHK)',
        location: 'Hamburg',
        startDate: '2016-09',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'Store P&L, KPIs & Inventory Control', level: 'Expert' },
      { name: 'Team Coaching, Hiring & Rota Planning', level: 'Expert' },
      { name: 'Visual Merchandising & POS Systems', level: 'Expert' },
    ],
    certifications: [],
    languages: [
      { name: 'German', level: 'Native' },
      { name: 'English', level: 'Fluent (C1)' },
    ],
  },
  {
    id: 'flight_attendant',
    name: 'Cabin Crew / Flight Attendant',
    nameFr: 'Hôtesse de l’Air / Steward (CCA)',
    category: 'trades_logistics',
    keywords: ['flight attendant', 'cabin crew', 'airline', 'cca', 'steward', 'hotesse', 'aviation'],
    requirementsSummary: 'CCA Attestation · Aviation Safety & CPR · Multilingual · Service Excellence',
    requirementsSummaryFr: 'CCA Cabin Crew · Sécurité & Secourisme · Multilingue · Service VIP',
    layout: 'circulaire',
    accent: 'indigo',
    fontFamily: 'lato',
    sampleName: ['Sofia', 'Reyes'],
    roleTitle: 'Senior Cabin Crew Member / Purser (EASA CCA)',
    city: 'Madrid, Spain',
    email: 's.reyes@cabincrew.example',
    phone: '+34 612 555 014',
    licenseNumber: 'EASA Cabin Crew Attestation #ES-CCA-9120',
    customPersonalFields: [
      { label: 'Aircraft Qualified', value: 'Airbus A320 / A350 · Boeing 787 Dreamliner' },
      { label: 'Reach & Swimming', value: '212cm Arm Reach · Certified Open-Water Swimmer' },
    ],
    summary:
      'Poised, EASA-certified Senior Cabin Crew Member with 6 years of long-haul passenger safety, medical emergency response, and business-class hospitality across 40+ international destinations.',
    experience: [
      {
        role: 'Cabin Purser — Long-Haul Fleet',
        company: 'Iberia Atlantic Airways',
        location: 'Madrid',
        startDate: '2021-05',
        endDate: '',
        current: true,
        highlights: [
          'Supervised 8 cabin crew members on 300-passenger widebody flights ensuring 100% pre-flight safety & security compliance.',
          'Managed 6 in-flight medical emergencies calmly in coordination with MedLink ground physicians.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.A. in Tourism & Aviation Hospitality',
        institution: 'Universidad Complutense de Madrid',
        location: 'Madrid',
        startDate: '2016-09',
        endDate: '2020-06',
      },
    ],
    skills: [
      { name: 'SEP Emergency Evacuation & Fire Fighting', level: 'Expert' },
      { name: 'Aviation First Aid, CPR & AED', level: 'Expert' },
      { name: 'Multicultural VIP Cabin Service', level: 'Expert' },
    ],
    certifications: [
      { title: 'EASA Cabin Crew Attestation (CCA)', subtitle: 'AESA', date: '2020' },
      { title: 'Annual SEP Recurrent & Dangerous Goods', subtitle: 'EASA Approved', date: '2025' },
    ],
    languages: [
      { name: 'Spanish', level: 'Native' },
      { name: 'English', level: 'Fluent (C2)' },
      { name: 'French', level: 'Conversational (B1)' },
    ],
  },
  {
    id: 'fitness_coach',
    name: 'Personal Trainer & Sports Coach',
    nameFr: 'Coach Sportif / Préparateur Physique',
    category: 'education_social',
    keywords: ['coach', 'fitness', 'trainer', 'sports', 'gym', 'nutrition', 'bpjeps'],
    requirementsSummary: 'NASM / BPJEPS Cert · Program Design · CPR/AED · Client Transformations',
    requirementsSummaryFr: 'BPJEPS / STAPS · Carte Pro Éducateur Sportif · PSC1 · Coaching',
    layout: 'moderne',
    accent: 'emerald',
    fontFamily: 'poppins',
    sampleName: ['Andre', 'Silva'],
    roleTitle: 'Certified Strength & Conditioning Coach (CSCS, NASM)',
    city: 'London, UK',
    email: 'a.silva@athleticlab.example',
    phone: '+44 7700 900814',
    licenseNumber: 'CIMSPA Level 3 PT & NSCA-CSCS',
    summary:
      'Results-driven Strength & Conditioning Coach with 6+ years designing evidence-based athletic training, post-rehab mobility, and nutrition habits for 120+ individual and group clients.',
    experience: [
      {
        role: 'Head Personal Trainer',
        company: 'Form & Motion Athletic Club',
        location: 'London',
        startDate: '2021-01',
        endDate: '',
        current: true,
        highlights: [
          'Delivered 32+ weekly 1-on-1 training sessions with an 88% 12-month client retention rate.',
          'Collaborated with sports physiotherapists to safely return 25+ runners and athletes from knee/shoulder injury.',
        ],
      },
    ],
    education: [
      {
        degree: 'B.Sc. in Sport & Exercise Science',
        institution: 'Loughborough University',
        location: 'UK',
        startDate: '2016-09',
        endDate: '2019-06',
      },
    ],
    skills: [
      { name: 'Periodized Strength & Mobility Programming', level: 'Expert' },
      { name: 'Movement Screening & Injury Prevention', level: 'Expert' },
      { name: 'Nutrition Coaching & Group Fitness Leadership', level: 'Advanced' },
    ],
    certifications: [
      { title: 'Certified Strength & Conditioning Specialist (CSCS)', subtitle: 'NSCA', date: '2021' },
      { title: 'First Aid, CPR & AED (Current)', subtitle: 'St John Ambulance', date: '2025' },
    ],
    languages: [
      { name: 'English', level: 'Native' },
      { name: 'Portuguese', level: 'Fluent' },
    ],
  },
];

export const ALL_PROFESSION_TEMPLATES: ProfessionTemplatePreset[] = [
  ...PROFESSION_TEMPLATES,
  ...EXTRA_PROFESSION_TEMPLATES,
];

/**
 * Generates a full, editable CVDocument pre-populated with all job-specific
 * fields, licenses, clearances, certifications, and tailored sections for any profession.
 */
export function buildProfessionCVDocument(
  preset: ProfessionTemplatePreset,
  locale: UILocale,
  profileDefaults?: ProfileDefaults
): CVDocument {
  const base = createBlankDocument(
    locale,
    locale === 'fr' ? preset.nameFr : preset.name
  );

  const enabledOptionalFields: PersonalOptionalFieldKey[] = [];
  if (preset.licenseNumber) enabledOptionalFields.push('licenseNumber');
  if (preset.securityClearance) enabledOptionalFields.push('securityClearance');
  if (preset.drivingLicense) enabledOptionalFields.push('drivingLicense');
  if (preset.workAuthorization) enabledOptionalFields.push('workAuthorization');
  if (preset.availability) enabledOptionalFields.push('availability');
  if (preset.website) enabledOptionalFields.push('website');
  if (preset.linkedin) enabledOptionalFields.push('linkedin');

  const activeSections: CVSectionKey[] = [
    'summary',
    'experience',
    'education',
    'skills',
  ];
  if (preset.certifications.length > 0) activeSections.push('certifications');
  if (preset.languages.length > 0) activeSections.push('languages');
  if (preset.courses && preset.courses.length > 0) activeSections.push('courses');
  if (preset.achievements && preset.achievements.length > 0) activeSections.push('achievements');

  const customSections: CVDocument['customSections'] = [];
  if (preset.extraSection) {
    const customId = `custom_${preset.id}_extra` as `custom_${string}`;
    customSections.push({
      id: customId,
      title: preset.extraSection.title,
      items: preset.extraSection.items.map((it) => ({
        id: createId('citem'),
        title: it.title,
        subtitle: it.subtitle,
        date: it.date,
        description: it.description,
      })),
    });
    activeSections.push(customId);
  }

  if (preset.references && preset.references.length > 0) {
    activeSections.push('references');
  }

  const useDefaults = Boolean(
    profileDefaults && (profileDefaults.firstName || profileDefaults.lastName)
  );

  return {
    ...base,
    id: createId('cv'),
    title: locale === 'fr' ? `CV — ${preset.nameFr}` : `${preset.name} CV`,
    templateId: preset.layout,
    design: {
      ...base.design,
      accent: preset.accent,
      fontFamily: preset.fontFamily,
      columnLayout: preset.columnLayout || 'left',
      backgroundPattern: preset.backgroundPattern || 'none',
      photoShape: preset.photoShape || 'circle',
    },
    activeSections,
    personal: {
      ...base.personal,
      firstName: useDefaults ? profileDefaults!.firstName : preset.sampleName[0],
      lastName: useDefaults ? profileDefaults!.lastName : preset.sampleName[1],
      role: preset.roleTitle,
      email: useDefaults && profileDefaults!.email ? profileDefaults!.email : preset.email,
      phone: useDefaults && profileDefaults!.phone ? profileDefaults!.phone : preset.phone,
      address: useDefaults && profileDefaults!.address ? profileDefaults!.address : '',
      postalCode: useDefaults && profileDefaults!.postalCode ? profileDefaults!.postalCode : '',
      city: useDefaults && profileDefaults!.city ? profileDefaults!.city : preset.city,
      photoUrl: useDefaults && profileDefaults!.photoUrl ? profileDefaults!.photoUrl : '',
      licenseNumber: preset.licenseNumber || '',
      securityClearance: preset.securityClearance || '',
      drivingLicense: preset.drivingLicense || '',
      workAuthorization: preset.workAuthorization || '',
      availability: preset.availability || '',
      website: preset.website || '',
      linkedin: preset.linkedin || '',
      enabledOptionalFields,
      customFields: (preset.customPersonalFields || []).map((cf) => ({
        id: createId('cf'),
        label: cf.label,
        value: cf.value,
      })),
    },
    summary: preset.summary,
    experience: preset.experience.map((e) => ({
      id: createId('exp'),
      role: e.role,
      company: e.company,
      location: e.location,
      startDate: e.startDate,
      endDate: e.endDate,
      current: Boolean(e.current),
      description: '',
      highlights: e.highlights,
    })),
    education: preset.education.map((ed) => ({
      id: createId('edu'),
      degree: ed.degree,
      institution: ed.institution,
      location: ed.location,
      startDate: ed.startDate,
      endDate: ed.endDate,
      current: false,
      honors: ed.honors || '',
      notes: '',
    })),
    skills: preset.skills.map((sk) => ({
      id: createId('sk'),
      name: sk.name,
      category: '',
      level: sk.level,
    })),
    certifications: preset.certifications.map((c) => ({
      id: createId('cert'),
      title: c.title,
      subtitle: c.subtitle,
      date: c.date,
      description: '',
    })),
    languages: preset.languages.map((l) => ({
      id: createId('lang'),
      name: l.name,
      level: l.level,
    })),
    courses: (preset.courses || []).map((c) => ({
      id: createId('crs'),
      title: c.title,
      subtitle: c.subtitle,
      date: c.date,
      description: '',
    })),
    achievements: (preset.achievements || []).map((a) => ({
      id: createId('ach'),
      title: a.title,
      subtitle: a.subtitle,
      date: a.date,
      description: '',
    })),
    references: (preset.references || []).map((r) => ({
      id: createId('ref'),
      name: r.name,
      organization: r.organization,
      phone: r.phone,
      email: r.email,
    })),
    customSections,
  };
}
