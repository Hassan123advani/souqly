import { describe, expect, it } from 'vitest';
import { escapeRegex, fuzzyTokenPattern, levenshtein, normalizeText, tokenize } from './text';

describe('search text helpers', () => {
  it('normalizes case, accents and punctuation', () => {
    expect(normalizeText('  Café-Crème,  BRÛLÉE!! ')).toBe('cafe creme brulee');
  });

  it('keeps Urdu and Arabic letters', () => {
    expect(normalizeText('جوتے، سستے!')).toBe('جوتے سستے');
    expect(normalizeText('حقيبة   جلد')).toBe('حقيبة جلد');
  });

  it('tokenizes and drops tokens that are too short', () => {
    expect(tokenize('A red T-shirt for men')).toEqual(['red', 'shirt', 'for', 'men']);
    expect(tokenize('a b c', 1)).toEqual(['a', 'b', 'c']);
    expect(tokenize('')).toEqual([]);
  });

  it('escapes regex metacharacters', () => {
    const raw = 'a.b*c+d?e(f)[g]{h}|i^j$k\\l';
    expect(new RegExp(`^${escapeRegex(raw)}$`).test(raw)).toBe(true);
    expect(new RegExp(`^${escapeRegex('a.c')}$`).test('abc')).toBe(false);
  });

  it('builds a fuzzy pattern that tolerates one extra character between letters', () => {
    const re = new RegExp(fuzzyTokenPattern('shrt'), 'i');
    expect(re.test('shirt')).toBe(true);
    expect(re.test('shoes')).toBe(false);
  });

  it('computes the Levenshtein distance', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('same', 'same')).toBe(0);
    expect(levenshtein('', 'abc')).toBe(3);
  });

  it('stops early once the distance is beyond max', () => {
    expect(levenshtein('abcdef', 'uvwxyz', 2)).toBe(3);
    expect(levenshtein('short', 'a much longer word', 2)).toBe(3);
  });
});
