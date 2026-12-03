import { describe, expect, it } from 'vitest';
import { csvCell } from './csv';

describe('csvCell numbers (security review L10)', () => {
  it('keeps negative numbers numeric but still neutralises text formulas', () => {
    expect(csvCell(-500)).toBe('-500');
    expect(csvCell('-500')).toBe("'-500");
    expect(csvCell('=1+1')).toBe("'=1+1");
  });
});
