import { CVPaperSize, UILocale } from '../types/cv';

export interface CountryOption {
  code: string;
  nameEn: string;
  nameFr: string;
  defaultLocale?: UILocale;
  defaultPaperSize?: CVPaperSize;
  photoRecommended: boolean;
}

const FRANCOPHONE_CODES = new Set([
  'BE',
  'BF',
  'BI',
  'BJ',
  'CD',
  'CF',
  'CG',
  'CH',
  'CI',
  'CM',
  'DJ',
  'DZ',
  'FR',
  'GA',
  'GN',
  'HT',
  'KM',
  'LU',
  'MA',
  'MC',
  'MG',
  'ML',
  'MR',
  'NE',
  'RW',
  'SN',
  'TD',
  'TG',
  'TN',
]);

const LETTER_PAPER_CODES = new Set(['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE']);

const NO_PHOTO_STANDARD_CODES = new Set(['US', 'CA', 'GB', 'AU', 'IE', 'NZ']);

const RAW_COUNTRIES: Array<[string, string, string]> = [
  ['AF', 'Afghanistan', 'Afghanistan'],
  ['ZA', 'South Africa', 'Afrique du Sud'],
  ['AL', 'Albania', 'Albanie'],
  ['DZ', 'Algeria', 'Algérie'],
  ['DE', 'Germany', 'Allemagne'],
  ['AD', 'Andorra', 'Andorre'],
  ['AO', 'Angola', 'Angola'],
  ['AG', 'Antigua and Barbuda', 'Antigua-et-Barbuda'],
  ['SA', 'Saudi Arabia', 'Arabie saoudite'],
  ['AR', 'Argentina', 'Argentine'],
  ['AM', 'Armenia', 'Arménie'],
  ['AU', 'Australia', 'Australie'],
  ['AT', 'Austria', 'Autriche'],
  ['AZ', 'Azerbaijan', 'Azerbaïdjan'],
  ['BS', 'Bahamas', 'Bahamas'],
  ['BH', 'Bahrain', 'Bahreïn'],
  ['BD', 'Bangladesh', 'Bangladesh'],
  ['BB', 'Barbados', 'Barbade'],
  ['BE', 'Belgium', 'Belgique'],
  ['BZ', 'Belize', 'Belize'],
  ['BJ', 'Benin', 'Bénin'],
  ['BT', 'Bhutan', 'Bhoutan'],
  ['BY', 'Belarus', 'Biélorussie'],
  ['MM', 'Myanmar', 'Birmanie (Myanmar)'],
  ['BO', 'Bolivia', 'Bolivie'],
  ['BA', 'Bosnia and Herzegovina', 'Bosnie-Herzégovine'],
  ['BW', 'Botswana', 'Botswana'],
  ['BR', 'Brazil', 'Brésil'],
  ['BN', 'Brunei', 'Brunei'],
  ['BG', 'Bulgaria', 'Bulgarie'],
  ['BF', 'Burkina Faso', 'Burkina Faso'],
  ['BI', 'Burundi', 'Burundi'],
  ['KH', 'Cambodia', 'Cambodge'],
  ['CM', 'Cameroon', 'Cameroun'],
  ['CA', 'Canada', 'Canada'],
  ['CV', 'Cape Verde', 'Cap-Vert'],
  ['CL', 'Chile', 'Chili'],
  ['CN', 'China', 'Chine'],
  ['CY', 'Cyprus', 'Chypre'],
  ['CO', 'Colombia', 'Colombie'],
  ['KM', 'Comoros', 'Comores'],
  ['CG', 'Republic of the Congo', 'Congo-Brazzaville'],
  ['CD', 'Democratic Republic of the Congo', 'Congo-Kinshasa (RDC)'],
  ['KR', 'South Korea', 'Corée du Sud'],
  ['KP', 'North Korea', 'Corée du Nord'],
  ['CR', 'Costa Rica', 'Costa Rica'],
  ['CI', "Côte d'Ivoire", "Côte d'Ivoire"],
  ['HR', 'Croatia', 'Croatie'],
  ['CU', 'Cuba', 'Cuba'],
  ['DK', 'Denmark', 'Danemark'],
  ['DJ', 'Djibouti', 'Djibouti'],
  ['DM', 'Dominica', 'Dominique'],
  ['EG', 'Egypt', 'Égypte'],
  ['AE', 'United Arab Emirates', 'Émirats arabes unis'],
  ['EC', 'Ecuador', 'Équateur'],
  ['ER', 'Eritrea', 'Érythrée'],
  ['ES', 'Spain', 'Espagne'],
  ['EE', 'Estonia', 'Estonie'],
  ['SZ', 'Eswatini', 'Eswatini'],
  ['US', 'United States', 'États-Unis'],
  ['ET', 'Ethiopia', 'Éthiopie'],
  ['FJ', 'Fiji', 'Fidji'],
  ['FI', 'Finland', 'Finlande'],
  ['FR', 'France', 'France'],
  ['GA', 'Gabon', 'Gabon'],
  ['GM', 'Gambia', 'Gambie'],
  ['GE', 'Georgia', 'Géorgie'],
  ['GH', 'Ghana', 'Ghana'],
  ['GR', 'Greece', 'Grèce'],
  ['GD', 'Grenada', 'Grenade'],
  ['GT', 'Guatemala', 'Guatemala'],
  ['GN', 'Guinea', 'Guinée'],
  ['GQ', 'Equatorial Guinea', 'Guinée équatoriale'],
  ['GW', 'Guinea-Bissau', 'Guinée-Bissau'],
  ['GY', 'Guyana', 'Guyana'],
  ['HT', 'Haiti', 'Haïti'],
  ['HN', 'Honduras', 'Honduras'],
  ['HU', 'Hungary', 'Hongrie'],
  ['IN', 'India', 'Inde'],
  ['ID', 'Indonesia', 'Indonésie'],
  ['IQ', 'Iraq', 'Irak'],
  ['IR', 'Iran', 'Iran'],
  ['IE', 'Ireland', 'Irlande'],
  ['IS', 'Iceland', 'Islande'],
  ['IL', 'Israel', 'Israël'],
  ['IT', 'Italy', 'Italie'],
  ['JM', 'Jamaica', 'Jamaïque'],
  ['JP', 'Japan', 'Japon'],
  ['JO', 'Jordan', 'Jordanie'],
  ['KZ', 'Kazakhstan', 'Kazakhstan'],
  ['KE', 'Kenya', 'Kenya'],
  ['KG', 'Kyrgyzstan', 'Kirghizistan'],
  ['KI', 'Kiribati', 'Kiribati'],
  ['KW', 'Kuwait', 'Koweït'],
  ['LA', 'Laos', 'Laos'],
  ['LS', 'Lesotho', 'Lesotho'],
  ['LV', 'Latvia', 'Lettonie'],
  ['LB', 'Lebanon', 'Liban'],
  ['LR', 'Liberia', 'Liberia'],
  ['LY', 'Libya', 'Libye'],
  ['LI', 'Liechtenstein', 'Liechtenstein'],
  ['LT', 'Lithuania', 'Lituanie'],
  ['LU', 'Luxembourg', 'Luxembourg'],
  ['MK', 'North Macedonia', 'Macédoine du Nord'],
  ['MG', 'Madagascar', 'Madagascar'],
  ['MY', 'Malaysia', 'Malaisie'],
  ['MW', 'Malawi', 'Malawi'],
  ['MV', 'Maldives', 'Maldives'],
  ['ML', 'Mali', 'Mali'],
  ['MT', 'Malta', 'Malte'],
  ['MA', 'Morocco', 'Maroc'],
  ['MU', 'Mauritius', 'Maurice'],
  ['MR', 'Mauritania', 'Mauritanie'],
  ['MX', 'Mexico', 'Mexique'],
  ['FM', 'Micronesia', 'Micronésie'],
  ['MD', 'Moldova', 'Moldavie'],
  ['MC', 'Monaco', 'Monaco'],
  ['MN', 'Mongolia', 'Mongolie'],
  ['ME', 'Montenegro', 'Monténégro'],
  ['MZ', 'Mozambique', 'Mozambique'],
  ['NA', 'Namibia', 'Namibie'],
  ['NR', 'Nauru', 'Nauru'],
  ['NP', 'Nepal', 'Népal'],
  ['NI', 'Nicaragua', 'Nicaragua'],
  ['NE', 'Niger', 'Niger'],
  ['NG', 'Nigeria', 'Nigeria'],
  ['NO', 'Norway', 'Norvège'],
  ['NZ', 'New Zealand', 'Nouvelle-Zélande'],
  ['OM', 'Oman', 'Oman'],
  ['UG', 'Uganda', 'Ouganda'],
  ['UZ', 'Uzbekistan', 'Ouzbékistan'],
  ['PK', 'Pakistan', 'Pakistan'],
  ['PW', 'Palau', 'Palaos'],
  ['PS', 'Palestine', 'Palestine'],
  ['PA', 'Panama', 'Panama'],
  ['PG', 'Papua New Guinea', 'Papouasie-Nouvelle-Guinée'],
  ['PY', 'Paraguay', 'Paraguay'],
  ['NL', 'Netherlands', 'Pays-Bas'],
  ['PE', 'Peru', 'Pérou'],
  ['PH', 'Philippines', 'Philippines'],
  ['PL', 'Poland', 'Pologne'],
  ['PT', 'Portugal', 'Portugal'],
  ['QA', 'Qatar', 'Qatar'],
  ['CF', 'Central African Republic', 'République centrafricaine'],
  ['DO', 'Dominican Republic', 'République dominicaine'],
  ['CZ', 'Czech Republic', 'République tchèque'],
  ['RO', 'Romania', 'Roumanie'],
  ['GB', 'United Kingdom', 'Royaume-Uni'],
  ['RU', 'Russia', 'Russie'],
  ['RW', 'Rwanda', 'Rwanda'],
  ['KN', 'Saint Kitts and Nevis', 'Saint-Kitts-et-Nevis'],
  ['SM', 'San Marino', 'Saint-Marin'],
  ['VC', 'Saint Vincent and the Grenadines', 'Saint-Vincent-et-les-Grenadines'],
  ['LC', 'Saint Lucia', 'Sainte-Lucie'],
  ['SB', 'Solomon Islands', 'Îles Salomon'],
  ['SV', 'El Salvador', 'Salvador'],
  ['WS', 'Samoa', 'Samoa'],
  ['ST', 'São Tomé and Príncipe', 'Sao Tomé-et-Principe'],
  ['SN', 'Senegal', 'Sénégal'],
  ['RS', 'Serbia', 'Serbie'],
  ['SC', 'Seychelles', 'Seychelles'],
  ['SL', 'Sierra Leone', 'Sierra Leone'],
  ['SG', 'Singapore', 'Singapour'],
  ['SK', 'Slovakia', 'Slovaquie'],
  ['SI', 'Slovenia', 'Slovénie'],
  ['SO', 'Somalia', 'Somalie'],
  ['SD', 'Sudan', 'Soudan'],
  ['SS', 'South Sudan', 'Soudan du Sud'],
  ['LK', 'Sri Lanka', 'Sri Lanka'],
  ['SE', 'Sweden', 'Suède'],
  ['CH', 'Switzerland', 'Suisse'],
  ['SR', 'Suriname', 'Suriname'],
  ['SY', 'Syria', 'Syrie'],
  ['TJ', 'Tajikistan', 'Tadjikistan'],
  ['TW', 'Taiwan', 'Taïwan'],
  ['TZ', 'Tanzania', 'Tanzanie'],
  ['TD', 'Chad', 'Tchad'],
  ['TH', 'Thailand', 'Thaïlande'],
  ['TL', 'Timor-Leste', 'Timor oriental'],
  ['TG', 'Togo', 'Togo'],
  ['TO', 'Tonga', 'Tonga'],
  ['TT', 'Trinidad and Tobago', 'Trinité-et-Tobago'],
  ['TN', 'Tunisia', 'Tunisie'],
  ['TM', 'Turkmenistan', 'Turkménistan'],
  ['TR', 'Turkey', 'Turquie'],
  ['TV', 'Tuvalu', 'Tuvalu'],
  ['UA', 'Ukraine', 'Ukraine'],
  ['UY', 'Uruguay', 'Uruguay'],
  ['VU', 'Vanuatu', 'Vanuatu'],
  ['VA', 'Vatican City', 'Vatican'],
  ['VE', 'Venezuela', 'Venezuela'],
  ['VN', 'Vietnam', 'Viêt Nam'],
  ['YE', 'Yemen', 'Yémen'],
  ['ZM', 'Zambia', 'Zambie'],
  ['ZW', 'Zimbabwe', 'Zimbabwe'],
];

export const COUNTRIES: CountryOption[] = RAW_COUNTRIES.map(([code, nameEn, nameFr]) => ({
  code,
  nameEn,
  nameFr,
  defaultLocale: FRANCOPHONE_CODES.has(code) ? 'fr' : 'en',
  defaultPaperSize: LETTER_PAPER_CODES.has(code) ? 'letter' : 'a4',
  photoRecommended: !NO_PHOTO_STANDARD_CODES.has(code),
}));

export function getCountryLabel(country: CountryOption, locale: UILocale): string {
  return locale === 'fr' ? country.nameFr : country.nameEn;
}

export function getSortedCountries(locale: UILocale): CountryOption[] {
  return [...COUNTRIES].sort((a, b) =>
    getCountryLabel(a, locale).localeCompare(getCountryLabel(b, locale), locale, {
      sensitivity: 'base',
    })
  );
}

export function findCountryByCode(code: string | null | undefined): CountryOption | undefined {
  if (!code) return undefined;
  return COUNTRIES.find((c) => c.code === code.toUpperCase());
}

const RESIDENCE_COUNTRY_KEY = 'vellum_residence_country_v1';

export function loadResidenceCountry(): string {
  try {
    const saved = window.localStorage.getItem(RESIDENCE_COUNTRY_KEY);
    if (saved && findCountryByCode(saved)) return saved.toUpperCase();
  } catch {
    // ignore storage errors
  }
  return '';
}

export function saveResidenceCountry(code: string): void {
  try {
    window.localStorage.setItem(RESIDENCE_COUNTRY_KEY, code.toUpperCase());
  } catch {
    // ignore storage errors
  }
}
