import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRODUCT_NAME, PRODUCT_REPOSITORY_URL } from './branding.js';

describe('visible product identity', () => {
  it('uses the fork brand and repository', () => {
    expect(PRODUCT_NAME).toBe('GameSave Go');
    expect(PRODUCT_REPOSITORY_URL).toBe('https://github.com/lyx5710317/gamesave-go');
  });

  it('uses the in-app logo for the browser tab and documentation', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(html).toMatch(/<link rel="icon"[^>]*href="\/src\/assets\/logo\.png"/);
    const logo = readFileSync(new URL('../assets/logo.png', import.meta.url));
    const docsIcon = readFileSync(new URL('../../../../../docs/icon.png', import.meta.url));
    expect(docsIcon.equals(logo)).toBe(true);
  });
});
