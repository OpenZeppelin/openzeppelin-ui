import { describe, expect, it } from 'vitest';

import componentsPackage from '../../../components/package.json';
import rendererPackage from '../../package.json';
import { rendererConfig } from '../config';

/**
 * UI Builder writes these ranges into the package.json of every app it exports,
 * over its own template. A range whose minimum sits below the kit's own
 * dependency floor lets an exported app install a version the kit never ran on.
 */

type Version = [number, number, number];

function caretMinimum(range: string): Version | null {
  const match = range.trim().match(/^\^(\d+)\.(\d+)\.(\d+)$/);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function compare(a: Version, b: Version): number {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

// The renderer's own floor wins; ui-components covers what only it depends on
// (e.g. @radix-ui/react-slot), since exported apps install it alongside the renderer.
const kitRanges: Record<string, string> = {
  ...componentsPackage.dependencies,
  ...rendererPackage.dependencies,
};

// Still on an older major than the kit: raising them is a breaking change for
// exported apps, so they are left as they are until that is done on purpose.
const KNOWN_OLDER_MAJOR = new Set(['tailwind-merge', '@radix-ui/react-select']);

const exportedRanges: Array<[string, string]> = [
  ...Object.entries(rendererConfig.coreDependencies),
  ...Object.values(rendererConfig.fieldDependencies).flatMap((field) =>
    Object.entries(field.runtimeDependencies)
  ),
];

const comparable = exportedRanges.flatMap(([name, exported]) => {
  const kitRange = kitRanges[name];
  const exportedMin = caretMinimum(exported);
  const kitMin = kitRange ? caretMinimum(kitRange) : null;
  return exportedMin && kitMin ? [{ name, exported, kitRange, exportedMin, kitMin }] : [];
});

describe('rendererConfig dependency ranges for exported apps', () => {
  it.each(['react', 'react-dom'])(
    'does not let %s resolve below the renderer’s own floor',
    (name) => {
      const floor = caretMinimum(rendererPackage.dependencies[name as 'react' | 'react-dom']);
      const exported = caretMinimum(rendererConfig.coreDependencies[name]);

      expect(floor).not.toBeNull();
      expect(exported).not.toBeNull();
      expect(compare(exported!, floor!)).toBeGreaterThanOrEqual(0);
    }
  );

  it('compares every exported range the kit itself depends on', () => {
    // Guards the parser: an empty list would make the floor checks pass vacuously.
    expect(comparable.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['react', 'react-dom', 'react-hook-form', 'clsx'])
    );
  });

  it.each(comparable.filter(({ name }) => !KNOWN_OLDER_MAJOR.has(name)))(
    '$name $exported is on the kit’s major and not below its floor $kitRange',
    ({ exportedMin, kitMin }) => {
      expect(exportedMin[0]).toBe(kitMin[0]);
      expect(compare(exportedMin, kitMin)).toBeGreaterThanOrEqual(0);
    }
  );

  it.each([...KNOWN_OLDER_MAJOR])(
    '%s is still on an older major (drop it from the list once raised)',
    (name) => {
      const entry = comparable.find((candidate) => candidate.name === name);
      expect(entry).toBeDefined();
      expect(entry!.exportedMin[0]).toBeLessThan(entry!.kitMin[0]);
    }
  );
});
