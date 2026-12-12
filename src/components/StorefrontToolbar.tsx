import { Building2 } from 'lucide-react';
import { Language } from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType } from '../state/useStorefront';

interface StorefrontToolbarProps {
  t: TranslationDictionary;
  buyerType: BuyerType;
  onSelectBuyerType: (type: BuyerType) => void;
  language: Language;
  onSelectLanguage: (lang: Language) => void;
}

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: Language.TR, label: 'TR' },
  { code: Language.EN, label: 'EN' },
  { code: Language.RU, label: 'RU' },
];

export function StorefrontToolbar({
  t,
  buyerType,
  onSelectBuyerType,
  language,
  onSelectLanguage,
}: StorefrontToolbarProps) {
  const isB2B = buyerType === 'B2B';

  return (
    <div
      className={`border-b transition-colors ${
        isB2B ? 'bg-orange-50/70 border-orange-200' : 'bg-neutral-50 border-neutral-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Customer Account Mode: Retail B2C vs Corporate B2B */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-neutral-600 whitespace-nowrap shrink-0">
            {t.customerTypes.label}
          </span>
          <div
            role="group"
            aria-label={t.customerTypes.label}
            className="inline-flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-md"
          >
            <button
              type="button"
              onClick={() => onSelectBuyerType('B2C')}
              aria-pressed={!isB2B}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isB2B
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
              }`}
            >
              {t.customerTypes.individual}
            </button>
            <button
              type="button"
              onClick={() => onSelectBuyerType('B2B')}
              aria-pressed={isB2B}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isB2B
                  ? 'bg-orange-500 text-white'
                  : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
              }`}
            >
              {t.customerTypes.corporate}
            </button>
          </div>

          {isB2B && (
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
              <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.customerTypes.b2bActiveNotice}</span>
            </span>
          )}
        </div>

        {/* Language Switcher — Latin codes TR / EN / RU */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-semibold text-neutral-600 whitespace-nowrap shrink-0">
            {t.languageLabel}
          </span>
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-md"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onSelectLanguage(lang.code)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
