// insight/pipes/parse-fingerprint.pipe.ts

import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Insight ids are 32-char lowercase hex fingerprints. */
@Injectable()
export class ParseFingerprintPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== 'string' || !/^[a-f0-9]{32}$/.test(value)) {
      throw new BadRequestException('Invalid insight id');
    }
    return value;
  }
}