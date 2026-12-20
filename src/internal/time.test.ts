import { describe, expect, it } from 'vitest';
import { tc } from './time';

describe('tc', () => {
  it('reads m:ss under an hour, rounding first so 59.6 s is 1:00 and never 0:60', () => {
    expect([0, 5, 59.6, 65, 3599.4].map(tc)).toEqual(['0:00', '0:05', '1:00', '1:05', '59:59']);
  });

  it('reads h:mm:ss from an hour, its minutes always two figures', () => {
    expect([3599.6, 3600, 3730, 7325].map(tc)).toEqual(['1:00:00', '1:00:00', '1:02:10', '2:02:05']);
  });
});
