import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { oid } from './oid';

describe('oid', () => {
  it('turns a hex string into an ObjectId', () => {
    const id = new Types.ObjectId();
    const out = oid(id.toHexString());
    expect(out).toBeInstanceOf(Types.ObjectId);
    expect(out.equals(id)).toBe(true);
  });

  it('accepts an ObjectId and returns an equal one', () => {
    const id = new Types.ObjectId();
    expect(oid(id).equals(id)).toBe(true);
  });

  it('rejects text that is not an ObjectId', () => {
    expect(() => oid('not-an-id')).toThrow();
  });
});
