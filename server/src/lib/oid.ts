import { Types } from 'mongoose';

/** The one ObjectId helper: accepts a string or an ObjectId (code review: dead code / duplication #3). */
export const oid = (id: string | Types.ObjectId): Types.ObjectId => new Types.ObjectId(String(id));
