import { describe, expect, it } from 'vitest';
import { AppError, forbidden, notFound, unauthenticated } from './AppError';

describe('AppError', () => {
  it('carries status, code, message and details', () => {
    const e = new AppError(422, 'INVALID', 'Bad input', { field: 'email' });
    expect(e).toBeInstanceOf(Error);
    expect(e).toMatchObject({ name: 'AppError', status: 422, code: 'INVALID', message: 'Bad input', details: { field: 'email' } });
  });
  it('builds the standard 404, 401 and 403 errors', () => {
    expect(notFound('Order')).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Order not found' });
    expect(notFound().message).toBe('Resource not found');
    expect(unauthenticated()).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
    expect(forbidden('Nope')).toMatchObject({ status: 403, code: 'FORBIDDEN', message: 'Nope' });
  });
});
