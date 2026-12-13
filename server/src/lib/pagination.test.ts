import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { cursorFilter, cursorSort, decodeCursor, encodeCursor, paginate } from './pagination';

describe('cursorSort', () => {
  it('sorts by _id only when the field is _id', () => expect(cursorSort('_id', -1)).toEqual({ _id: -1 }));
  it('adds _id as a tie-breaker for other fields', () => expect(cursorSort('price', 1)).toEqual({ price: 1, _id: 1 }));
});

describe('cursorFilter', () => {
  it('returns an empty filter without a cursor', () => expect(cursorFilter('price', 1)).toEqual({}));
  it('uses $lt for descending and $gt for ascending _id order', () => {
    const id = new Types.ObjectId();
    const cursor = encodeCursor(id, id);
    expect(cursorFilter('_id', -1, cursor)).toEqual({ _id: { $lt: id } });
    expect(cursorFilter('_id', 1, cursor)).toEqual({ _id: { $gt: id } });
  });
  it('breaks ties on _id for other fields', () => {
    const id = new Types.ObjectId();
    expect(cursorFilter('price', -1, encodeCursor(500, id))).toEqual({
      $or: [{ price: { $lt: 500 } }, { price: 500, _id: { $lt: id } }],
    });
  });
});

describe('paginate', () => {
  const mk = (n: number) => Array.from({ length: n }, () => ({ _id: new Types.ObjectId(), price: 1 }));
  it('has no next cursor when everything fits', () => expect(paginate(mk(3), 3, '_id')).toMatchObject({ nextCursor: null }));
  it('trims to the limit and points the cursor at the last kept item', () => {
    const items = mk(4);
    const page = paginate(items, 3, '_id');
    expect(page.items).toHaveLength(3);
    expect(decodeCursor(page.nextCursor!).id).toEqual(items[2]!._id);
  });
});
