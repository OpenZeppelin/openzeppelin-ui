/**
 * TODO: check and verify that we still need this file...
 *
 * Renderer Configuration
 *
 * This file defines the dependencies required for different field types
 * and core dependencies for the renderer.
 */
import type { RendererConfig } from './types/RendererConfig';

/**
 * Configuration for the renderer package
 * Used by the export system to determine dependencies for exported forms
 */
export const rendererConfig: RendererConfig = {
  // Core dependencies required by all exported forms. UI Builder writes these ranges
  // over its template, so they must not fall below the kit's own floors
  // (enforced by __tests__/config.dependencyFloors.test.ts).
  coreDependencies: {
    react: '^19.3.1',
    'react-dom': '^19.3.1',
    'react-hook-form': '^7.79.0',
    '@radix-ui/react-label': '^2.1.20',
    '@radix-ui/react-slot': '^1.5.3',
    'class-variance-authority': '^0.7.1',
    clsx: '^2.1.1',
    'tailwind-merge': '^1.14.0',
    '@openzeppelin/ui-renderer': '^0.1.0',
    '@openzeppelin/ui-types': '^0.1.0',
    '@openzeppelin/ui-utils': '^0.1.0',
  },

  // Field-specific dependencies
  fieldDependencies: {
    // Text field dependencies
    text: {
      runtimeDependencies: {},
    },

    // Number field dependencies
    number: {
      runtimeDependencies: {},
    },

    // Address field dependencies
    address: {
      runtimeDependencies: {},
    },

    // Boolean field dependencies
    checkbox: {
      runtimeDependencies: {
        '@radix-ui/react-checkbox': '^1.4.4',
      },
    },

    // Select field dependencies
    select: {
      runtimeDependencies: {
        '@radix-ui/react-select': '^1.2.2',
      },
    },

    // Radio field dependencies
    radio: {
      runtimeDependencies: {
        '@radix-ui/react-radio-group': '^1.5.4',
      },
    },

    // Date field dependencies
    date: {
      runtimeDependencies: {
        'react-datepicker': '^4.16.0',
      },
      devDependencies: {
        '@types/react-datepicker': '^4.11.2',
      },
    },

    // Amount field dependencies
    amount: {
      runtimeDependencies: {},
    },

    // Progress component dependencies
    progress: {
      runtimeDependencies: {
        '@radix-ui/react-progress': '^1.2.4',
      },
    },
  },
};
