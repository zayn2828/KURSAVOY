import { Language } from '../types';

/**
 * Regional Data Internationalization (i18n) Formatting Helpers for Titanz Ambalaj.
 * Formats currency amounts, numbers, and ISO dates according to the active locale
 * (`en-US`, `tr-TR`, `ru-RU`) using the standard ECMAScript `Intl` API.
 *
 * @module @titanz/core/i18n
 */

const LOCALE_MAP: Record<Language, string> = {
  [Language.EN]: 'en-US',
  [Language.TR]: 'tr-TR',
  [Language.RU]: 'ru-RU',
};

/**
 * Resolves the BCP 47 locale tag for an application language.
 *
 * @param {Language} lang - Active UI language.
 * @returns {string} BCP 47 locale identifier (`en-US`, `tr-TR`, or `ru-RU`).
 */
export function getLocaleTag(lang: Language): string {
  return LOCALE_MAP[lang] ?? 'en-US';
}

/**
 * Formats a monetary value according to the active locale's grouping, decimal separator,
 * and currency symbol placement rules.
 *
 * @param {number} amount - Monetary amount to format.
 * @param {Language} [lang=Language.EN] - Active UI language.
 * @param {string} [currency='USD'] - ISO 4217 currency code.
 * @returns {string} Locale-formatted currency string.
 */
export function formatCurrency(
  amount: number,
  lang: Language = Language.EN,
  currency = 'USD'
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(getLocaleTag(lang), {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

/**
 * Formats a numeric quantity using the active locale's thousands and decimal separators.
 *
 * @param {number} value - Numeric value to format.
 * @param {Language} [lang=Language.EN] - Active UI language.
 * @returns {string} Locale-formatted number string.
 */
export function formatNumber(value: number, lang: Language = Language.EN): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(getLocaleTag(lang)).format(safeValue);
}

/**
 * Formats an ISO timestamp or `Date` object according to regional date (and optional time) conventions.
 *
 * @param {string | Date} value - ISO 8601 date string or `Date` instance.
 * @param {Language} [lang=Language.EN] - Active UI language.
 * @param {boolean} [includeTime=false] - Whether to include hours and minutes.
 * @returns {string} Locale-formatted date/time string, or the original string if invalid.
 */
export function formatDate(
  value: string | Date,
  lang: Language = Language.EN,
  includeTime = false
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : '';
  }

  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }
    : {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      };

  return new Intl.DateTimeFormat(getLocaleTag(lang), options).format(date);
}
