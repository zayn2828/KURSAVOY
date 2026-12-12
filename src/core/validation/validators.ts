import { Language } from '../types';

/**
 * Regular Expression Validation Library for Titanz Ambalaj.
 * Validates customer email addresses, phone numbers, corporate/individual tax IDs,
 * and warehouse SKU codes across Turkish, English, and Russian locales.
 *
 * @module @titanz/core/validation
 */
export const VALIDATION_PATTERNS = {
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  phone: /^\+?[0-9]{10,15}$/,
  taxId: /^[A-Z0-9-]{6,20}$/i,
  sku: /^TIT-[A-Z]{2,3}-[0-9]{3,4}$/,
} as const;

/** Result object returned by all regex validator helpers. */
export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const ERROR_MESSAGES: Record<
  'email' | 'phone' | 'taxId' | 'sku' | 'required',
  Record<Language, string>
> = {
  required: {
    en: 'This field is required.',
    tr: 'Bu alan zorunludur.',
    ru: 'Это поле обязательно для заполнения.',
  },
  email: {
    en: 'Enter a valid email address such as name@company.com.',
    tr: 'name@company.com formatında geçerli bir e-posta adresi girin.',
    ru: 'Введите корректный адрес электронной почты, например name@company.com.',
  },
  phone: {
    en: 'Enter 10 to 15 digits with optional leading + sign.',
    tr: 'Başında + olabilir şekilde 10 ile 15 rakam arasında telefon numarası girin.',
    ru: 'Введите от 10 до 15 цифр, допускается знак + в начале.',
  },
  taxId: {
    en: 'Company or tax code must be 6 to 20 letters, numbers, or hyphens.',
    tr: 'Firma veya vergi kodu 6 ile 20 karakter arasında harf, rakam veya tire içermelidir.',
    ru: 'Код компании или налоговый номер должен содержать от 6 до 20 букв, цифр или дефисов.',
  },
  sku: {
    en: 'SKU must match format TIT-XX-000 such as TIT-FC-101.',
    tr: 'SKU kodu TIT-FC-101 gibi TIT-XX-000 formatında olmalıdır.',
    ru: 'Артикул SKU должен соответствовать формату TIT-XX-000, например TIT-FC-101.',
  },
};

/**
 * Strips spaces, hyphens, parentheses, and dots from a raw phone string before regex testing.
 *
 * @param {string} raw - Raw user phone input.
 * @returns {string} Compact normalized phone string.
 */
export function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s\-().]/g, '');
}

/**
 * Validates an email address against `VALIDATION_PATTERNS.email`.
 *
 * @param {string} value - Candidate email address.
 * @param {Language} [lang=Language.EN] - Active UI language for error localization.
 * @returns {ValidationResult} Validation status and localized error message if invalid.
 */
export function validateEmail(value: string, lang: Language = Language.EN): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, error: ERROR_MESSAGES.required[lang] };
  }
  if (!VALIDATION_PATTERNS.email.test(trimmed)) {
    return { valid: false, error: ERROR_MESSAGES.email[lang] };
  }
  return { valid: true };
}

/**
 * Validates a phone number (10-15 digits with optional leading `+`).
 *
 * @param {string} value - Candidate phone number.
 * @param {Language} [lang=Language.EN] - Active UI language for error localization.
 * @returns {ValidationResult} Validation status and localized error message if invalid.
 */
export function validatePhone(value: string, lang: Language = Language.EN): ValidationResult {
  const cleaned = normalizePhoneInput(value.trim());
  if (!cleaned) {
    return { valid: false, error: ERROR_MESSAGES.required[lang] };
  }
  if (!VALIDATION_PATTERNS.phone.test(cleaned)) {
    return { valid: false, error: ERROR_MESSAGES.phone[lang] };
  }
  return { valid: true };
}

/**
 * Validates a lightweight Company or Tax Code (6 to 20 alphanumeric characters or hyphens).
 *
 * @param {string} value - Candidate company or tax code.
 * @param {boolean} required - Whether an empty value should be rejected.
 * @param {Language} [lang=Language.EN] - Active UI language for error localization.
 * @returns {ValidationResult} Validation status and localized error message if invalid.
 */
export function validateTaxId(
  value: string,
  required: boolean,
  lang: Language = Language.EN
): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? { valid: false, error: ERROR_MESSAGES.required[lang] } : { valid: true };
  }
  if (!VALIDATION_PATTERNS.taxId.test(trimmed)) {
    return { valid: false, error: ERROR_MESSAGES.taxId[lang] };
  }
  return { valid: true };
}

/**
 * Validates a Titanz warehouse SKU code matching `TIT-XX-000` (e.g. `TIT-FC-101`).
 *
 * @param {string} value - Candidate SKU code.
 * @param {Language} [lang=Language.EN] - Active UI language for error localization.
 * @returns {ValidationResult} Validation status and localized error message if invalid.
 */
export function validateSku(value: string, lang: Language = Language.EN): ValidationResult {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return { valid: false, error: ERROR_MESSAGES.required[lang] };
  }
  if (!VALIDATION_PATTERNS.sku.test(trimmed)) {
    return { valid: false, error: ERROR_MESSAGES.sku[lang] };
  }
  return { valid: true };
}
