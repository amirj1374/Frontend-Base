import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { uiKitCssAliases, uiKitRuntimeAliases } from '../../build/uiKitLink';

describe('linked CSS selection', () => {
  it('leaves public package exports to the registry install when unlinked', () => {
    expect(uiKitRuntimeAliases(null)).toEqual([]);
    expect(uiKitCssAliases(null)).toEqual([]);
  });

  it('uses exactly one base and resolves optional styles from the same package', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'ui-kit-css-'));
    const dist = path.join(root, 'dist');
    const link = { root, aliases: [] };
    try {
      mkdirSync(dist);
      writeFileSync(path.join(dist, 'shell.css'), '.core{}');
      expect(uiKitRuntimeAliases(link)).toHaveLength(1);
      const [feature] = uiKitRuntimeAliases(link);
      for (const name of [
        'inputs',
        'shared',
        'loading',
        'table',
        'layout',
        'forms',
        'form-tools',
        'chat',
        'stepper',
        'pdf-viewer',
        'runtime',
        'utils'
      ]) {
        expect(('@amirjalili1374/ui-kit/' + name).replace(feature.find, feature.replacement)).toBe(path.join(dist, name + '.es.js'));
      }
      const [base, optional] = uiKitCssAliases(link);
      expect(base.replacement).toBe(path.join(dist, 'shell.css'));
      expect('@amirjalili1374/ui-kit/shell.css'.replace(base.find, base.replacement)).toBe(base.replacement);
      for (const name of ['table', 'chat', 'stepper', 'pdf-viewer']) {
        const file = 'styles/' + name + '.css';
        expect(('@amirjalili1374/ui-kit/' + file).replace(optional.find, optional.replacement)).toBe(path.join(dist, file));
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
