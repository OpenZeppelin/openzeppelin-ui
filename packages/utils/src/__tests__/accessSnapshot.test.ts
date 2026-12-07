import { describe, expect, it } from 'vitest';

import type { AccessSnapshot } from '@openzeppelin/ui-types';

import { deserializeSnapshot, serializeSnapshot, validateSnapshot } from '../access/snapshot';

/** Builds a snapshot from loosely typed input so malformed shapes can be exercised. */
function snapshotOf(value: Record<string, unknown>): AccessSnapshot {
  return { roles: [], ...value } as unknown as AccessSnapshot;
}

describe('validateSnapshot', () => {
  describe('ownership', () => {
    it.each([
      ['an owner address', { owner: 'GOWNER' }],
      ['no owner (renounced)', { owner: null, state: 'renounced' }],
    ])('accepts %s', (_label, ownership) => {
      expect(validateSnapshot(snapshotOf({ ownership }))).toBe(true);
    });

    it.each([
      ['null ownership', null],
      ['a non-object', 'GOWNER'],
      ['an empty owner', { owner: '  ' }],
      ['a numeric owner', { owner: 42 }],
      ['a missing owner', {}],
    ])('rejects %s', (_label, ownership) => {
      expect(validateSnapshot(snapshotOf({ ownership }))).toBe(false);
    });
  });

  describe('admin', () => {
    it('accepts a snapshot without admin', () => {
      expect(validateSnapshot({ roles: [] })).toBe(true);
    });

    it.each([
      ['an account admin', { admin: 'GADMIN', state: 'active', adminAddressKind: 'account' }],
      ['a contract admin', { admin: 'CADMIN', state: 'active', adminAddressKind: 'contract' }],
      ['an admin of unknown kind', { admin: 'GADMIN' }],
      ['no admin', { admin: null }],
    ])('accepts %s', (_label, admin) => {
      expect(validateSnapshot(snapshotOf({ admin }))).toBe(true);
    });

    it.each([
      ['null admin info', null],
      ['a non-object', 'GADMIN'],
      ['an empty admin', { admin: '' }],
      ['a numeric admin', { admin: 7 }],
      ['a missing admin', { state: 'active' }],
    ])('rejects %s', (_label, admin) => {
      expect(validateSnapshot(snapshotOf({ admin }))).toBe(false);
    });

    it('round-trips an admin through serialize and deserialize', () => {
      const snapshot: AccessSnapshot = {
        roles: [],
        admin: { admin: 'CADMIN', state: 'active', adminAddressKind: 'contract' },
      };

      expect(deserializeSnapshot(serializeSnapshot(snapshot))).toEqual(snapshot);
    });

    it('refuses to deserialize a malformed admin', () => {
      expect(() => deserializeSnapshot(JSON.stringify({ roles: [], admin: { admin: 7 } }))).toThrow(
        'Invalid snapshot structure after deserialization'
      );
    });
  });
});
