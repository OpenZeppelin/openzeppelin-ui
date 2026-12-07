/**
 * Type-level tests for the single-admin access control fields.
 *
 * Compile-time assertions: the new fields are optional (objects written before they
 * existed still type-check), exported from the package index, and reject invalid values.
 * `pnpm typecheck` fails if they drift (the build compiles only the package entry, not tests).
 *
 * Runtime `expect`s exist only so Vitest registers the file.
 */

import { describe, expect, it } from 'vitest';

import type {
  AccessControlCapabilities,
  AccessControlLabels,
  AccessSnapshot,
  AdminAddressKind,
  AdminInfo,
} from '../../index';

// --- Objects without the new fields still satisfy the widened interfaces ---
const legacyCapabilities = {
  hasOwnable: false,
  hasTwoStepOwnable: false,
  hasAccessControl: true,
  hasTwoStepAdmin: true,
  hasEnumerableRoles: true,
  supportsHistory: true,
  verifiedAgainstOZInterfaces: true,
} satisfies AccessControlCapabilities;

const legacyAdminInfo = { admin: 'GABC', state: 'active' } satisfies AdminInfo;

const legacySnapshot = { roles: [] } satisfies AccessSnapshot;

// --- A single-admin contract (e.g., Stellar Asset Contract) ---
const labels = {
  contractType: 'Stellar Asset Contract',
  features: ['One-Step Admin Transfer'],
  adminName: 'Asset Admin',
  adminDescription: 'Can mint, clawback, set authorization and replace the admin.',
} satisfies AccessControlLabels;

const singleAdminCapabilities = {
  ...legacyCapabilities,
  hasAccessControl: false,
  hasTwoStepAdmin: false,
  hasEnumerableRoles: false,
  supportsHistory: false,
  verifiedAgainstOZInterfaces: false,
  hasSingleAdmin: true,
  hasOneStepAdminTransfer: true,
  labels,
} satisfies AccessControlCapabilities;

const contractAdmin = {
  admin: 'CCEL',
  state: 'active',
  adminAddressKind: 'contract',
} satisfies AdminInfo;

const singleAdminSnapshot = { roles: [], admin: contractAdmin } satisfies AccessSnapshot;

// Every label is optional.
const emptyLabels = {} satisfies AccessControlLabels;

// --- Invalid values are rejected ---
// @ts-expect-error -- only 'account' | 'contract' are address kinds
const invalidKind: AdminAddressKind = 'multisig';

const invalidAdminInfo: AdminInfo = {
  admin: 'GABC',
  // @ts-expect-error -- adminAddressKind is a closed union
  adminAddressKind: 'wallet',
};

const invalidLabels: AccessControlLabels = {
  // @ts-expect-error -- features is a list of badge strings
  features: 'One-Step Admin Transfer',
};

describe('single-admin access control types', () => {
  it('accept objects written before the fields existed', () => {
    expect(legacyCapabilities).not.toHaveProperty('hasSingleAdmin');
    expect(legacyAdminInfo).not.toHaveProperty('adminAddressKind');
    expect(legacySnapshot).not.toHaveProperty('admin');
  });

  it('describe a single-admin contract', () => {
    expect(singleAdminCapabilities.labels.contractType).toBe('Stellar Asset Contract');
    expect(singleAdminSnapshot.admin.adminAddressKind).toBe('contract');
    expect(emptyLabels).toEqual({});
  });

  it('keep the invalid fixtures referenced', () => {
    expect([invalidKind, invalidAdminInfo, invalidLabels]).toHaveLength(3);
  });
});
