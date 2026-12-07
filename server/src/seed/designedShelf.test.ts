import { describe, expect, it } from 'vitest';
import { designedShelf } from './catalog';

describe('designed placeholder shelf for stores without photos (Hissa 3)', () => {
  it('toys and books stores get three text-free illustrations', () => {
    for (const slug of ['kids-toys', 'books-stationery']) {
      const shelf = designedShelf(slug);
      expect(shelf).toHaveLength(3);
      for (const uri of shelf) {
        expect(uri).toMatch(/^data:image\/svg\+xml;base64,/);
        const svg = Buffer.from(uri.split(',')[1]!, 'base64').toString('utf8');
        expect(svg).not.toMatch(/<text[^>]*>[^<]+<\/text>/); // no baked-in language
      }
    }
    expect(designedShelf('no-such-category')).toEqual([]);
  });
});
