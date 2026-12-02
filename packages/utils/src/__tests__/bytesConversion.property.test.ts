/**
 * Property-based tests for the hex and base64 converters: fast-check generates
 * byte arrays and strings, and each property must hold for every one of them.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { base64ToBytes, bytesToHex, hexToBytes, stringToBytes } from '../bytesConversion';

const bytes = fc.uint8Array({ maxLength: 64 });

/** Even-length hex in mixed case, with or without the `0x` prefix. */
const hexString = fc
  .tuple(
    fc.boolean(),
    fc
      .array(fc.stringMatching(/^[0-9a-fA-F]{2}$/), { maxLength: 64 })
      .map((pairs) => pairs.join(''))
  )
  .map(([prefixed, digits]) => ({ digits, hex: prefixed ? `0x${digits}` : digits }));

function toBase64(data: Uint8Array): string {
  return btoa(String.fromCharCode(...data));
}

describe('bytesConversion properties', () => {
  it('round-trips bytes through hex, with or without the prefix', () => {
    fc.assert(
      fc.property(bytes, fc.boolean(), (data, withPrefix) => {
        const hex = bytesToHex(data, withPrefix);
        expect(hex).toMatch(withPrefix ? /^0x([0-9a-f]{2})*$/ : /^([0-9a-f]{2})*$/);
        expect(hex.length).toBe(data.length * 2 + (withPrefix ? 2 : 0));
        expect(hexToBytes(hex)).toEqual(data);
      })
    );
  });

  it('decodes any even-length hex and re-encodes it in lower case', () => {
    fc.assert(
      fc.property(hexString, ({ digits, hex }) => {
        const decoded = hexToBytes(hex);
        expect(decoded).toHaveLength(digits.length / 2);
        expect(bytesToHex(decoded)).toBe(digits.toLowerCase());
        expect(stringToBytes(hex, 'hex')).toEqual(decoded);
      })
    );
  });

  it('accepts exactly the strings that are prefixed or bare even-length hex', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ maxLength: 16 }),
          fc
            .tuple(fc.constantFrom('', '0x', '0X'), fc.stringMatching(/^[0-9a-fA-FxX]{0,9}$/))
            .map(([prefix, body]) => prefix + body)
        ),
        (input) => {
          const valid = /^(0x)?([0-9a-fA-F]{2})*$/.test(input);
          if (valid) {
            expect(() => hexToBytes(input)).not.toThrow();
          } else {
            expect(() => hexToBytes(input)).toThrow(Error);
          }
        }
      ),
      { numRuns: 500 }
    );
  });

  it('round-trips bytes through base64, bare or as a data URL', () => {
    fc.assert(
      fc.property(bytes, fc.boolean(), (data, asDataUrl) => {
        const encoded = asDataUrl
          ? `data:application/octet-stream;base64,${toBase64(data)}`
          : toBase64(data);
        expect(base64ToBytes(encoded)).toEqual(data);
        expect(stringToBytes(encoded, 'base64')).toEqual(data);
      })
    );
  });
});
