/**
 * Static guards for the Persian-only application (approved decision T14/A5).
 * They fail fast if multilingual infrastructure or untranslated UI text returns.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const projectRoot = join(import.meta.dirname, '..', '..');
const srcRoot = join(projectRoot, 'src');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|vue)$/.test(path) && !/\.spec\.ts$/.test(path) ? [path] : [];
  });
}

const files = sourceFiles(srcRoot);
const PERSIAN = /[؀-ۿ]/;

describe('Persian-only application guards', () => {
  it('does not use vue-i18n or translation helpers', () => {
    const offenders = files.filter((file) => /from ['"]vue-i18n['"]|useI18n\(|\$t\(|i18n\.global/.test(readFileSync(file, 'utf8')));
    expect(offenders.map((file) => relative(projectRoot, file))).toEqual([]);
  });

  it('does not depend on vue-i18n or vee-validate', () => {
    const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const all = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(Object.keys(all).filter((name) => name === 'vue-i18n' || name === 'vee-validate')).toEqual([]);
  });

  it('has no static English-only user-facing attributes in templates', () => {
    const offenders: string[] = [];
    for (const file of files.filter((path) => path.endsWith('.vue'))) {
      const template = (readFileSync(file, 'utf8').match(/<template>[\s\S]*<\/template>/) ?? [''])[0].replace(/<!--[\s\S]*?-->/g, '');
      for (const match of template.matchAll(/\s(label|placeholder|title|aria-label|alt)="([^"]*)"/g)) {
        const value = match[2];
        if (/[A-Za-z]{2,}/.test(value) && !PERSIAN.test(value)) offenders.push(`${relative(projectRoot, file)}: ${match[1]}="${value}"`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
