import { describe, expect, it } from 'vitest';
import { typedNumber } from './decimal';

const typed: Record<string, [string, number | null][]> = {
  'en-GB': [['24,990', 24990], ['20,000', 20000], ['1,234.50', 1234.5], ['1.234,50', 1234.5], ['24.990', 24.99], ['1,5', 1.5], ['0,125', 0.125], ['1,234,567', 1234567], ['$24,990 USD', 24990], ['-5', -5], ['−5', -5], ['.5', 0.5], ['12.', 12], ['1999,008,00', null], ['1.2.3', null], ['12-5', null], ['abc', null], ['', null]],
  'pt-BR': [['24.990', 24990], ['24,990', 24.99], ['1.234,50', 1234.5], ['1,234.50', 1234.5], ['1,5', 1.5], ['1.5', 1.5], ['1.234.567', 1234567], ['0.500', 0.5], ['R$ 24.990', 24990], ['1999,008,00', null]],
};

describe('typedNumber', () => {
  for (const [locale, rows] of Object.entries(typed)) {
    it.each(rows)(`reads "%s" in ${locale} as %s`, (words, number) => expect(typedNumber(words, '', locale)).toBe(number));
  }

  it('drops the unit it was given', () => expect(typedNumber('24,990 USD', 'USD', 'en')).toBe(24990));
});
