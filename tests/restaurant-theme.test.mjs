import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_THEME, THEME_PRESETS, normalizeRestaurantTheme, restaurantThemeStyle, contrastRatio } from '../src/config/restaurantTheme.ts';

test('old profiles and malformed theme data retain the Cave palette', () => {
  for (const value of [undefined, null, [], 'green', { accent: null }, { accent: 'red' }, { accent: '#fff' }, { accent: 'url(example.com)' }]) {
    assert.deepEqual(normalizeRestaurantTheme(value), DEFAULT_THEME);
  }
  assert.deepEqual(normalizeRestaurantTheme({ accent: '#aabbcc', extra: 'ignored' }), { accent: '#AABBCC' });
});

test('custom colors retain readable button labels and workspace accents', () => {
  for (const accent of [...THEME_PRESETS.map(p => p.accent), '#FFFFFF', '#000000', '#FFFF00', '#00FFFF', '#FF00FF', '#00FF00', '#777777']) {
    const style = restaurantThemeStyle({ accent });
    assert.ok(contrastRatio(style['--brand-primary'], '#FFFFFF') >= 4.5, `${accent}: button text`);
    assert.ok(contrastRatio(style['--brand-accent-light'], '#FFFFFF') >= 4.5, `${accent}: light text`);
    assert.ok(contrastRatio(style['--brand-accent-dark'], '#252D38') >= 4.5, `${accent}: dark text`);
  }
});

test('themes remain scoped and Cave keeps its established guest palette', () => {
  const cave = restaurantThemeStyle(DEFAULT_THEME);
  const forest = restaurantThemeStyle({ accent: '#25634C' });
  assert.equal(cave['--brand-bg'], '#120F0D');
  assert.equal(cave['--brand-accent'], '#C6A477');
  assert.notEqual(forest['--brand-bg'], cave['--brand-bg']);
  assert.notEqual(forest['--brand-paper'], cave['--brand-paper']);
  assert.deepEqual(restaurantThemeStyle(DEFAULT_THEME), cave);
  assert.equal(forest['--brand-primary-rgb'].split(',').length, 3);
});
