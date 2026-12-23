import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../../test/fake-figma';
import { markManaged } from '../file/ownership';
import { importToFigma } from '../import-to-figma';
import { createImportLog } from '../log';
import { createTokenModel } from '../tokens/create-token-model';

const CONFIG = JSON.stringify({
  themes: { t: { colors: { accent: '#0062ba', neutral: '#24272b' } } },
});

let fake: FakeFigma;
beforeEach(() => {
  fake = createFakeFigma();
  vi.stubGlobal('figma', fake.api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('effect styles', () => {
  it('deletes a style it created that is not in the config, and keeps one renamed by hand', async () => {
    const model = await createTokenModel(CONFIG);
    await importToFigma(model);
    // Created by an earlier import, and no longer in the config.
    const obsolete = fake.api.createEffectStyle();
    obsolete.name = 'shadow/old';
    markManaged(obsolete as unknown as EffectStyle);
    // Created by the import, then renamed by hand to build on it: it's the user's now.
    const renamed = fake.effectStyles[0];
    const renamedFrom = renamed.name;
    renamed.name = 'My shadow';
    const madeByHand = fake.api.createEffectStyle();
    madeByHand.name = 'Card shadow';
    const log = createImportLog();

    await importToFigma(model, log);

    expect(obsolete.removed).toBe(true);
    expect(renamed.removed).toBe(false);
    expect(madeByHand.removed).toBe(false);
    expect(log.changes).toEqual([
      { action: 'deleted', kind: 'effect-style', name: 'shadow/old' },
      { action: 'created', kind: 'effect-style', name: renamedFrom },
    ]);
    expect(log.warnings).toEqual([]);
  });

  it('only writes a style whose shadows changed', async () => {
    const model = await createTokenModel(CONFIG);
    await importToFigma(model);
    const [changed] = fake.effectStyles;
    changed.effects = [];
    fake.resetWrites();
    const log = createImportLog();

    await importToFigma(model, log);

    expect(fake.writes.effectStyles).toBe(1);
    expect(log.changes).toEqual([
      expect.objectContaining({
        action: 'updated',
        kind: 'effect-style',
        name: changed.name,
      }),
    ]);
  });
});
