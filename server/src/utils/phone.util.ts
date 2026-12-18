
import { BadRequestException } from '@nestjs/common';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export function normalizePhoneNumber(phoneNumber: string): string {
  const parsed = parsePhoneNumberFromString(phoneNumber, 'KE');

  if (!parsed || !parsed.isValid()) {
    throw new BadRequestException('Invalid phone number.');
  }

  return parsed.number;
}
