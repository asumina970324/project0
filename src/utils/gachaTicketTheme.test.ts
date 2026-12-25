import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANNER_TICKET_PALETTES,
  resolveBannerTicketTheme,
} from './gachaTicketTheme';

test('resolveBannerTicketTheme assigns distinct ticket palettes to different banners using default accents', () => {
  const bannerA = {
    id: 'banner-heartful-limit',
    kind: 'limit' as const,
    accentFrom: '#1E1B4B',
    accentTo: '#9A3412',
  };
  const bannerB = {
    id: 'banner-summer-idol',
    kind: 'limit' as const,
    accentFrom: '#1E1B4B',
    accentTo: '#9A3412',
  };
  const bannerC = {
    id: 'banner-standard-pool',
    kind: 'normal' as const,
    accentFrom: '#1E1B4B',
    accentTo: '#9A3412',
  };

  const themeA = resolveBannerTicketTheme(bannerA, 0);
  const themeB = resolveBannerTicketTheme(bannerB, 1);
  const themeC = resolveBannerTicketTheme(bannerC, 2);

  assert.notEqual(themeA.id, themeB.id);
  assert.notEqual(themeB.id, themeC.id);
  assert.notEqual(themeA.fromHex, themeB.fromHex);
  assert.equal(themeC.seal, 'VÉ MỜI THƯỜNG');
  assert.ok(BANNER_TICKET_PALETTES.length >= 6);
});

test('resolveBannerTicketTheme honors customized banner accentFrom and accentTo colors', () => {
  const custom = resolveBannerTicketTheme(
    {
      id: 'banner-custom-ice',
      kind: 'limit',
      accentFrom: '#0EA5E9',
      accentTo: '#14B8A6',
    },
    0
  );

  assert.equal(custom.fromHex, '#0EA5E9');
  assert.equal(custom.toHex, '#14B8A6');
  assert.equal(custom.seal, 'VÉ MỜI GIỚI HẠN');
});
