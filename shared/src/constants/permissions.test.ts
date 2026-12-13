import { describe, expect, it } from 'vitest';
import {
  ADMIN_PERMISSIONS,
  ALL_PERMISSIONS,
  hasPermission,
  PERMISSIONS,
  PLATFORM_ROLE_PERMISSIONS,
  STORE_PERMISSIONS,
  STORE_ROLE_PERMISSIONS,
} from './permissions';
import { PLATFORM_ROLES, STORE_ROLES } from './roles';

describe('permissions', () => {
  it('uses unique permission strings split between admin and store', () => {
    expect(new Set(ALL_PERMISSIONS).size).toBe(ALL_PERMISSIONS.length);
    expect(ADMIN_PERMISSIONS.length + STORE_PERMISSIONS.length).toBe(ALL_PERMISSIONS.length);
  });

  it('defines permissions for every role', () => {
    expect(Object.keys(PLATFORM_ROLE_PERMISSIONS).sort()).toEqual([...PLATFORM_ROLES].sort());
    expect(Object.keys(STORE_ROLE_PERMISSIONS).sort()).toEqual([...STORE_ROLES].sort());
  });

  it('never mixes admin and store permissions inside one role family', () => {
    for (const perms of Object.values(PLATFORM_ROLE_PERMISSIONS)) {
      for (const p of perms) expect(p.startsWith('admin.')).toBe(true);
    }
    for (const perms of Object.values(STORE_ROLE_PERMISSIONS)) {
      for (const p of perms) expect(p.startsWith('store.')).toBe(true);
    }
  });

  it('gives SUPER_ADMIN everything but keeps staff and money management away from ADMIN', () => {
    expect(PLATFORM_ROLE_PERMISSIONS.SUPER_ADMIN).toEqual(ADMIN_PERMISSIONS);
    const admin = PLATFORM_ROLE_PERMISSIONS.ADMIN;
    expect(admin).not.toContain(PERMISSIONS.ADMIN_STAFF_MANAGE);
    expect(admin).not.toContain(PERMISSIONS.ADMIN_FINANCE_MANAGE);
    expect(admin).not.toContain(PERMISSIONS.ADMIN_BILLING_MANAGE);
  });

  it('keeps staff and finance management with the store owner', () => {
    expect(STORE_ROLE_PERMISSIONS.OWNER).toEqual(STORE_PERMISSIONS);
    expect(STORE_ROLE_PERMISSIONS.MANAGER).not.toContain(PERMISSIONS.STORE_STAFF_MANAGE);
    expect(STORE_ROLE_PERMISSIONS.MANAGER).not.toContain(PERMISSIONS.STORE_FINANCE_MANAGE);
  });

  it('limits riders and cashiers to their own jobs', () => {
    expect(STORE_ROLE_PERMISSIONS.RIDER).toEqual([PERMISSIONS.STORE_DELIVERY_PERFORM]);
    expect(STORE_ROLE_PERMISSIONS.CASHIER).not.toContain(PERMISSIONS.STORE_ORDERS_MANAGE);
  });

  it('hasPermission handles missing grants', () => {
    expect(hasPermission(undefined, PERMISSIONS.ADMIN_DASHBOARD)).toBe(false);
    expect(hasPermission([], PERMISSIONS.ADMIN_DASHBOARD)).toBe(false);
    expect(hasPermission([PERMISSIONS.ADMIN_DASHBOARD], PERMISSIONS.ADMIN_DASHBOARD)).toBe(true);
  });
});
