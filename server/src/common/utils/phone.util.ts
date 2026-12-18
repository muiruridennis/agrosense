// common/utils/phone.util.ts
//
// ONE place that decides what a phone number is. Auth, farm members and
// registration must all use it, otherwise the same person ends up with two
// accounts ("0712345678" vs "+254712345678") or cannot log in.

import { BadRequestException } from '@nestjs/common';
// The "mobile" metadata set can tell mobile numbers from landlines. (The default
// "min" set cannot: a Nairobi landline passes isValid() there.)
import { parsePhoneNumberFromString } from 'libphonenumber-js/mobile';

/**
 * E.164 form of a number that can receive SMS, or null. Default region is
 * Kenya, so "0712345678" and "0112345678" work; valid mobile numbers from other
 * countries are accepted in international format.
 */
export function tryNormalizeMobilePhone(raw: string | null | undefined): string | null {
  const parsed = parsePhoneNumberFromString((raw ?? '').trim(), 'KE');
  const type = parsed?.getType();
  if (!parsed || !parsed.isValid() || (type !== 'MOBILE' && type !== 'FIXED_LINE_OR_MOBILE')) {
    return null;
  }
  return parsed.number;
}

/** Same, but throws a 400 with a message suitable for showing to the user. */
export function normalizeMobilePhone(raw: string): string {
  const normalized = tryNormalizeMobilePhone(raw);
  if (!normalized) {
    throw new BadRequestException(
      'Enter a valid mobile phone number. Landlines cannot receive login codes by SMS.',
    );
  }
  return normalized;
}

/** +254712345678 -> +2547•••••678 */
export function maskPhone(phone: string): string {
  if (phone.length <= 8) return '••••';
  return `${phone.slice(0, 5)}${'•'.repeat(phone.length - 8)}${phone.slice(-3)}`;
}


/**
 * Normalises a phone number to E.164 so the same buyer cannot be saved twice
 * as "0712 345 678" and "+254712345678".
 *
 * Accepts Kenyan local formats (07xx, 01xx, 7xx, 1xx, 254..., +254...) and any
 * other number already written with a "+" or "00" country prefix.
 */
export function normalizePhone(raw: string): string {
  const s = raw.replace(/[\s\-().]/g, '');

  let e164 = '';
  if (s.startsWith('+')) e164 = s;
  else if (s.startsWith('00')) e164 = `+${s.slice(2)}`;
  else if (/^0[17]\d{8}$/.test(s)) e164 = `+254${s.slice(1)}`;
  else if (/^[17]\d{8}$/.test(s)) e164 = `+254${s}`;
  else if (/^254[17]\d{8}$/.test(s)) e164 = `+${s}`;

  const generic = /^\+[1-9]\d{7,14}$/.test(e164);
  const kenyaOk = !e164.startsWith('+254') || /^\+254[17]\d{8}$/.test(e164);
  if (!generic || !kenyaOk) {
    throw new BadRequestException(
      'Enter a valid phone number, for example 0712 345 678',
    );
  }
  return e164;
}