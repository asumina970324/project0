import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules enforces Eight Pillars and covers every blueprint collection', () => {
  // Pillar 1/Global Safety Net
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // Email spoofing & verified sign-in guard + case-insensitive invite matching
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.auth\.token\.email\.lower\(\)/);
  assert.match(rulesText, /asumina970324@gmail\.com/);

  // No blanket workspace listing
  assert.match(rulesText, /match \/workspaces\/\{workspaceId\}[\s\S]*?allow list:\s*if false;/);
  assert.match(rulesText, /match \/users\/\{userId\}\/private\/\{docId\}[\s\S]*?allow list:\s*if false;/);

  // Subcollection list rules enforce resource.data.workspaceId == workspaceId
  for (const sub of ['invites', 'skins', 'characters', 'weapons', 'combos', 'banners', 'news', 'submissions']) {
    const blockRegex = new RegExp(
      `match /${sub}/\\{[^}]+\\}[\\s\\S]*?allow list:[\\s\\S]*?resource\\.data\\.workspaceId == workspaceId`
    );
    assert.match(rulesText, blockRegex, `Missing workspaceId check on ${sub} list rule`);
  }

  // Every blueprint firestore path has matching block in firestore.rules
  const expectedMatchers = [
    'match /workspaces/{workspaceId}',
    'match /invites/{inviteEmail}',
    'match /skins/{skinId}',
    'match /characters/{charId}',
    'match /weapons/{weaponId}',
    'match /combos/{comboId}',
    'match /banners/{bannerId}',
    'match /news/{slideId}',
    'match /submissions/{submissionId}',
    'match /users/{userId}/private/{docId}',
  ];
  for (const matcher of expectedMatchers) {
    assert.ok(rulesText.includes(matcher), `Missing rule matcher: ${matcher}`);
  }
  // Character enriched metadata fields, weapons, QTV moderation fields, & NewsSlide targets
  for (const field of [
    'elementKey',
    'combatRoleKey',
    'characterKind',
    'elementForms',
    'duoPartners',
    'nation',
    'species',
    'versionAdded',
    'e6ImageUrl',
    'bonds',
    'recommendedTeams',
    'weaponType',
    'passiveDescription',
    'requireApproval',
    'reviewedByUid',
  ]) {
    assert.ok(rulesText.includes(`'${field}'`), `Missing field in firestore.rules: ${field}`);
  }
  assert.ok(rulesText.includes("incoming().status == 'pending'"), 'Missing pending-only enforcement on submission create');
  assert.ok(rulesText.includes("existing().status == 'pending'"), 'Missing terminal status lock on submission update');
  assert.ok(rulesText.includes("'pity5'"), 'Missing pity5 field in firestore.rules');
  assert.ok(rulesText.includes("'characters'"), 'Missing characters targetTab in firestore.rules');
  assert.ok(rulesText.includes("'weapons'"), 'Missing weapons targetTab in firestore.rules');
  assert.ok(rulesText.includes("'weapon'"), 'Missing weapon submission entityType in firestore.rules');
  assert.match(rulesText, /function isValidWeapon[\s\S]*?'combatRoleKey'/);
  assert.match(rulesText, /match \/weapons\/\{weaponId\}[\s\S]*?'combatRoleKey'/);
  assert.match(
    rulesText,
    /match \/submissions\/\{submissionId\}[\s\S]*?allow get:[\s\S]*?resource == null && isWorkspaceContributor\(workspaceId\)/
  );
  assert.match(
    rulesText,
    /match \/workspaces\/\{workspaceId\}[\s\S]*?allow get:[\s\S]*?resource == null/
  );
  for (const crystalField of [
    'specialTag',
    'crystalGemCost',
    'stonePurple',
    'crystalGem',
    'crystalShards',
    'crystalPity',
    'crystalTotalRolls',
    'crystalChestCount',
    'crystalChestPicks',
    'crystalPoolSkinIds',
    'crystalChestCharacters',
    'crystalMaterials',
    'crystal',
  ]) {
    assert.ok(rulesText.includes(`'${crystalField}'`), `Missing Crystal field in firestore.rules: ${crystalField}`);
  }
  assert.ok(Object.keys(blueprint.firestore).length >= 10);
});
