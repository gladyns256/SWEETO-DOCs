import React from 'react';
import { UILocale } from '../types/cv';
import { CustomSelect } from './CustomSelect';

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTHS_FR = [
  'Janv.',
  'Févr.',
  'Mars',
  'Avr.',
  'Mai',
  'Juin',
  'Juil.',
  'Août',
  'Sept.',
  'Oct.',
  'Nov.',
  'Déc.',
];

const ALL_MONTH_LOOKUP: Record<string, number> = {
  jan: 0,
  january: 0,
  'janv.': 0,
  janvier: 0,
  feb: 1,
  february: 1,
  'févr.': 1,
  fevr: 1,
  février: 1,
  fevrier: 1,
  mar: 2,
  march: 2,
  mars: 2,
  apr: 3,
  april: 3,
  'avr.': 3,
  avril: 3,
  may: 4,
  mai: 4,
  jun: 5,
  june: 5,
  juin: 5,
  jul: 6,
  july: 6,
  'juil.': 6,
  juillet: 6,
  aug: 7,
  august: 7,
  août: 7,
  aout: 7,
  sep: 8,
  sept: 8,
  'sept.': 8,
  september: 8,
  septembre: 8,
  oct: 9,
  october: 9,
  'oct.': 9,
  octobre: 9,
  nov: 10,
  november: 10,
  'nov.': 10,
  novembre: 10,
  dec: 11,
  december: 11,
  'déc.': 11,
  décembre: 11,
  decembre: 11,
};

const CURRENT_YEAR = 2026;
const YEARS: string[] = Array.from({ length: 65 }, (_, i) => String(CURRENT_YEAR + 6 - i));

export function parseMonthYear(value: string): { monthIndex: number | ''; year: string } {
  const trimmed = value.trim();
  if (!trimmed) return { monthIndex: '', year: '' };

  const yearMatch = trimmed.match(/\b(19\d{2}|20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : '';

  const withoutYear = trimmed.replace(/\b(19\d{2}|20\d{2})\b/, '').trim().toLowerCase();
  const monthToken = withoutYear.split(/[\s/-]+/).find((t) => t in ALL_MONTH_LOOKUP);
  const monthIndex = monthToken !== undefined ? ALL_MONTH_LOOKUP[monthToken] : '';

  return { monthIndex, year };
}

export function formatMonthYear(
  monthIndex: number | '',
  year: string,
  locale: UILocale
): string {
  const months = locale === 'fr' ? MONTHS_FR : MONTHS_EN;
  if (monthIndex !== '' && year) {
    return `${months[monthIndex]} ${year}`;
  }
  if (year) return year;
  if (monthIndex !== '') return months[monthIndex];
  return '';
}

interface MonthYearPickerProps {
  value: string;
  locale: UILocale;
  disabled?: boolean;
  onChange: (formatted: string) => void;
}

export const MonthYearPicker: React.FC<MonthYearPickerProps> = ({
  value,
  locale,
  disabled = false,
  onChange,
}) => {
  const { monthIndex, year } = parseMonthYear(value);
  const months = locale === 'fr' ? MONTHS_FR : MONTHS_EN;

  const handleMonthChange = (rawMonth: string) => {
    const nextMonth = rawMonth === '' ? '' : Number(rawMonth);
    onChange(formatMonthYear(nextMonth, year, locale));
  };

  const handleYearChange = (nextYear: string) => {
    onChange(formatMonthYear(monthIndex, nextYear, locale));
  };

  const monthOptions = [
    { value: '', label: locale === 'fr' ? 'Mois' : 'Month' },
    ...months.map((m, idx) => ({ value: String(idx), label: m })),
  ];

  const yearOptions = [
    { value: '', label: locale === 'fr' ? 'Année' : 'Year' },
    ...YEARS.map((y) => ({ value: y, label: y, className: 'font-mono tabular-nums' })),
  ];

  return (
    <div className="grid grid-cols-[1fr_98px] gap-1.5">
      <CustomSelect
        ariaLabel={locale === 'fr' ? 'Mois' : 'Month'}
        disabled={disabled}
        value={monthIndex === '' ? '' : String(monthIndex)}
        placeholder={locale === 'fr' ? 'Mois' : 'Month'}
        options={monthOptions}
        onChange={handleMonthChange}
      />
      <CustomSelect
        ariaLabel={locale === 'fr' ? 'Année' : 'Year'}
        disabled={disabled}
        value={year}
        align="right"
        placeholder={locale === 'fr' ? 'Année' : 'Year'}
        options={yearOptions}
        onChange={handleYearChange}
      />
    </div>
  );
};
