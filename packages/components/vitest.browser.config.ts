import { readFileSync } from 'fs';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

/**
 * Lets a suite run under `prefers-reduced-motion: reduce` through the real media query, so a
 * `motion-reduce:` utility is tested as the browser applies it. Call it from a test through
 * `commands.emulateReducedMotion(true | false)` from `vitest/browser`.
 */
const emulateReducedMotion: BrowserCommand<[reduce: boolean]> = async (ctx, reduce) => {
  await ctx.page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
};

/**
 * Browser suite (Chromium / Playwright). Not used by `pnpm test` (jsdom).
 * Local: `pnpm test:browser`. CI: `.github/workflows/ci.yml` after jsdom tests.
 */
export default defineConfig({
  // Tailwind compiles only the stylesheets a suite imports (`src/__tests__/kit-styles.browser.css`); suites that
  // import none run unstyled, as before.
  plugins: [react(), tailwindcss()],
  define: {
    __PACKAGE_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@styles': path.resolve(__dirname, '../styles'),
    },
  },
  test: {
    globals: true,
    passWithNoTests: true,
    include: ['src/**/*.browser.test.ts', 'src/**/*.browser.test.tsx'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: 'chromium' }],
      commands: { emulateReducedMotion },
    },
  },
});
