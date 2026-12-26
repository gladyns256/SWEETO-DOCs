import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  CountryOption,
  findCountryByCode,
  getCountryLabel,
  getSortedCountries,
} from '../data/countries';
import { UILocale } from '../types/cv';

interface CountryResidenceModalProps {
  locale: UILocale;
  initialCountryCode?: string;
  allowClose?: boolean;
  onConfirm: (country: CountryOption) => void;
  onClose?: () => void;
}

export const CountryResidenceModal: React.FC<CountryResidenceModalProps> = ({
  locale,
  initialCountryCode = '',
  allowClose = false,
  onConfirm,
  onClose,
}) => {
  const isFr = locale === 'fr';
  const [selectedCode, setSelectedCode] = useState(initialCountryCode);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [showError, setShowError] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const sortedCountries = useMemo(() => getSortedCountries(locale), [locale]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedCountries;
    return sortedCountries.filter(
      (c) =>
        c.nameFr.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q
    );
  }, [sortedCountries, query]);

  const selectedCountry = useMemo(
    () => findCountryByCode(selectedCode),
    [selectedCode]
  );

  useEffect(() => {
    if (!dropdownOpen) return;
    const activeIdx = selectedCode
      ? filteredCountries.findIndex((c) => c.code === selectedCode)
      : 0;
    setHighlightedIdx(activeIdx >= 0 ? activeIdx : 0);
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, [dropdownOpen, filteredCountries, selectedCode]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          filteredCountries.length ? (prev + 1) % filteredCountries.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          filteredCountries.length
            ? (prev - 1 + filteredCountries.length) % filteredCountries.length
            : 0
        );
      } else if (e.key === 'Enter' && filteredCountries[highlightedIdx]) {
        e.preventDefault();
        setSelectedCode(filteredCountries[highlightedIdx].code);
        setShowError(false);
        setDropdownOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen, filteredCountries, highlightedIdx]);

  useEffect(() => {
    if (!dropdownOpen || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-country-idx="${highlightedIdx}"]`
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIdx, dropdownOpen]);

  const handleConfirm = () => {
    if (!selectedCountry) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onConfirm(selectedCountry);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#0B2351]/45 backdrop-blur-[2px] flex items-start sm:items-center justify-center p-4 pt-16 sm:p-6 overflow-y-auto"
      onClick={() => {
        if (allowClose && onClose) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="country-residence-title"
        className="relative w-full max-w-[560px] bg-white rounded-2xl border border-blue-100 shadow-2xl px-6 sm:px-12 py-9 sm:py-11"
        onClick={(e) => e.stopPropagation()}
      >
        {allowClose && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0F244D] hover:bg-blue-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <h2
          id="country-residence-title"
          className="text-center text-xl sm:text-[26px] font-medium tracking-tight text-[#0F244D] leading-snug"
        >
          {isFr
            ? 'Quel est votre pays de résidence ?'
            : 'What is your country of residence?'}
        </h2>

        {/* Custom Dropdown (no native <select>) */}
        <div ref={dropdownRef} className="relative mt-7 max-w-[430px] mx-auto">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            onClick={() => {
              setDropdownOpen((prev) => !prev);
              setQuery('');
            }}
            className={`w-full min-h-[50px] px-4 py-3 rounded-xl bg-white text-left text-[15px] flex items-center justify-between gap-3 transition-colors ${
              dropdownOpen
                ? 'border-2 border-[#0F244D] ring-2 ring-blue-600/10'
                : showError
                ? 'border border-rose-400 hover:border-rose-500'
                : 'border border-slate-300 hover:border-blue-400'
            }`}
          >
            <span
              className={`truncate ${
                selectedCountry ? 'text-[#0F244D] font-medium' : 'text-slate-600'
              }`}
            >
              {selectedCountry
                ? getCountryLabel(selectedCountry, locale)
                : isFr
                ? 'Sélectionnez votre pays'
                : 'Select your country'}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-600 shrink-0 transition-transform duration-150 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-300 rounded-lg shadow-xl overflow-hidden">
              <div className="p-2 border-b border-blue-100 bg-[#F5F8FF] flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlightedIdx(0);
                  }}
                  placeholder={isFr ? 'Rechercher un pays...' : 'Search a country...'}
                  className="w-full bg-transparent text-sm text-[#0F244D] placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label={isFr ? 'Effacer' : 'Clear'}
                    className="p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div
                ref={listRef}
                role="listbox"
                aria-label={isFr ? 'Pays de résidence' : 'Country of residence'}
                className="max-h-[300px] overflow-y-auto py-1"
              >
                {filteredCountries.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    {isFr ? 'Aucun pays trouvé.' : 'No country found.'}
                  </p>
                ) : (
                  filteredCountries.map((country, idx) => {
                    const isHighlighted = idx === highlightedIdx;
                    const isSelected = country.code === selectedCode;
                    return (
                      <button
                        key={country.code}
                        type="button"
                        role="option"
                        data-country-idx={idx}
                        aria-selected={isSelected}
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        onClick={() => {
                          setSelectedCode(country.code);
                          setShowError(false);
                          setDropdownOpen(false);
                          setQuery('');
                        }}
                        className={`w-full px-4 py-2 text-left text-[15px] leading-snug transition-colors ${
                          isHighlighted
                            ? 'bg-blue-600 text-white font-medium'
                            : isSelected
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-[#0F244D] hover:bg-blue-600 hover:text-white'
                        }`}
                      >
                        {getCountryLabel(country, locale)}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {selectedCountry && !showError && (
            <p className="mt-2.5 text-center text-xs text-slate-500">
              {selectedCountry.defaultPaperSize === 'letter' ? 'US Letter' : 'Format A4'}
              {' · '}
              {selectedCountry.photoRecommended
                ? isFr
                  ? 'CV avec photo courant'
                  : 'Photo commonly included'
                : isFr
                ? 'CV sans photo recommandé'
                : 'No-photo resume recommended'}
            </p>
          )}

          {showError && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#0F244D]"
            >
              <span className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                <X className="w-3 h-3 stroke-[3]" />
              </span>
              <span>
                {isFr
                  ? 'Il nous manque cette information.'
                  : 'We are missing this information.'}
              </span>
            </div>
          )}
        </div>

        {/* Centered OK Button */}
        <div className="mt-9 flex justify-center">
          <button
            type="button"
            onClick={handleConfirm}
            className="min-w-[140px] px-10 py-3 rounded-full bg-[#0F244D] hover:bg-blue-700 text-white text-sm font-semibold tracking-wide shadow-sm transition-colors"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
