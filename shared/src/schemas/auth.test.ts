import { describe, expect, it } from 'vitest';
import {
  changePasswordSchema,
  emailSchema,
  loginSchema,
  otpCodeSchema,
  passwordSchema,
  passwordStrength,
  phoneSchema,
  secondFactorCodeSchema,
  signupSchema,
} from './auth';

describe('emailSchema', () => {
  it('trims and lowercases', () => expect(emailSchema.parse('  Ali@Example.COM ')).toBe('ali@example.com'));
  it('rejects invalid emails', () => expect(emailSchema.safeParse('not-an-email').success).toBe(false));
});

describe('passwordSchema', () => {
  it('accepts letters plus digits', () => expect(passwordSchema.safeParse('souq1234').success).toBe(true));
  it('rejects short, letterless and digitless passwords', () => {
    expect(passwordSchema.safeParse('a1').success).toBe(false);
    expect(passwordSchema.safeParse('12345678').success).toBe(false);
    expect(passwordSchema.safeParse('abcdefgh').success).toBe(false);
  });
});

describe('phoneSchema', () => {
  it('accepts international numbers', () => expect(phoneSchema.safeParse('+923001234567').success).toBe(true));
  it('rejects numbers that are too short or start with 0', () => {
    expect(phoneSchema.safeParse('12345').success).toBe(false);
    expect(phoneSchema.safeParse('03001234567').success).toBe(false);
  });
});

describe('second factor and OTP codes', () => {
  it('accepts a 6-digit code and a recovery code', () => {
    expect(secondFactorCodeSchema.safeParse('123456').success).toBe(true);
    expect(secondFactorCodeSchema.safeParse('ABCDE-12345').success).toBe(true);
    expect(secondFactorCodeSchema.safeParse('ABCDE12345').success).toBe(true);
  });
  it('rejects malformed codes', () => {
    expect(secondFactorCodeSchema.safeParse('12345').success).toBe(false);
    expect(secondFactorCodeSchema.safeParse('ABC-123').success).toBe(false);
    expect(otpCodeSchema.safeParse('12345a').success).toBe(false);
  });
});

describe('signupSchema and loginSchema', () => {
  it('normalizes the signup email', () => {
    const out = signupSchema.parse({ name: ' Ayesha ', email: 'A@B.COM', password: 'secret123' });
    expect(out).toMatchObject({ name: 'Ayesha', email: 'a@b.com' });
  });
  it('requires a password on login but not the totp', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
  });
});

describe('changePasswordSchema', () => {
  const base = { currentPassword: 'old12345', newPassword: 'new12345', confirmPassword: 'new12345' };
  it('accepts a valid change', () => expect(changePasswordSchema.safeParse(base).success).toBe(true));
  it('rejects mismatched confirmation', () => {
    const r = changePasswordSchema.safeParse({ ...base, confirmPassword: 'other123' });
    expect(r.success).toBe(false);
  });
  it('rejects reusing the current password', () => {
    const r = changePasswordSchema.safeParse({ ...base, newPassword: 'old12345', confirmPassword: 'old12345' });
    expect(r.success).toBe(false);
  });
});

describe('passwordStrength', () => {
  it('scores weak to strong', () => {
    expect(passwordStrength('abc')).toBe(0);
    expect(passwordStrength('abcdefgh')).toBe(1);
    expect(passwordStrength('abcdefghijkl')).toBe(2);
    expect(passwordStrength('Abcdefghijkl')).toBe(3);
    expect(passwordStrength('Abcdefghij1!')).toBe(4);
  });
});
