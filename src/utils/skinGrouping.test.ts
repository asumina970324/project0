import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultData } from './persistence';
import {
  collectSortedVersions,
  compareVersionLabelsDesc,
  groupSkinsByMode,
  normalizeVersionLabel,
  UNSPECIFIED_VERSION_LABEL,
} from './skinGrouping';

test('normalizeVersionLabel and compareVersionLabelsDesc sort versions newest-first naturally', () => {
  assert.equal(normalizeVersionLabel('  Ver 2.4 '), 'Ver 2.4');
  assert.equal(normalizeVersionLabel(''), UNSPECIFIED_VERSION_LABEL);
  assert.equal(normalizeVersionLabel(undefined), UNSPECIFIED_VERSION_LABEL);

  const raw = ['Ver 2.3', UNSPECIFIED_VERSION_LABEL, 'Ver 2.10', 'Ver 2.4', 'Ver 1.9'];
  const sorted = [...raw].sort(compareVersionLabelsDesc);
  assert.deepEqual(sorted, [
    'Ver 2.10',
    'Ver 2.4',
    'Ver 2.3',
    'Ver 1.9',
    UNSPECIFIED_VERSION_LABEL,
  ]);
});

test('collectSortedVersions and groupSkinsByMode divide skins by versionAdded', () => {
  const defaults = createDefaultData();
  const extraSkin = {
    ...defaults.skins[0],
    id: 'skin-v25-test',
    name: 'Test Ver 2.5',
    versionAdded: 'Ver 2.5',
  };
  const noVerSkin = {
    ...defaults.skins[1],
    id: 'skin-no-ver',
    name: 'No Version Skin',
    versionAdded: '',
  };

  const all = [noVerSkin, ...defaults.skins, extraSkin];
  const versions = collectSortedVersions(all);
  assert.deepEqual(versions, ['Ver 2.6', 'Ver 2.5', 'Ver 2.4', 'Ver 2.3', UNSPECIFIED_VERSION_LABEL]);

  const grouped = groupSkinsByMode(all, 'version');
  assert.equal(grouped[0].groupTitle, 'Ver 2.6');
  assert.equal(grouped[1].groupTitle, 'Ver 2.5');
  assert.equal(grouped[1].items.length, 1);
  assert.equal(grouped[2].groupTitle, 'Ver 2.4');
  assert.equal(grouped[3].groupTitle, 'Ver 2.3');
  assert.equal(grouped[4].groupTitle, UNSPECIFIED_VERSION_LABEL);
});
