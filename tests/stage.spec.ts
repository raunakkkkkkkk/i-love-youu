import { expect, test, type Page } from '@playwright/test';

interface Diagnostics {
  phase: string;
  seqTime: number;
  zoom: number;
  paused: boolean;
  glyphCount: number;
  spot: { x: number; y: number; manual: boolean };
  cardVisible: boolean;
  cardPinned: boolean;
  spotPayload: { id: string } | null;
  beatPulse: number;
  rendererMode: string;
}

async function snapshot(page: Page) {
  return page.evaluate(() =>
    (window as unknown as { __FOREVER__: () => Diagnostics }).__FOREVER__(),
  );
}
async function visit(page: Page, time: number) {
  await page.goto('/?t=' + time);
  await page.waitForFunction(() => '__FOREVER__' in window);
  return snapshot(page);
}

test('local stage, camera stops, timeline, tooltip and keyboard controls', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('request', (req) => {
    if (!/^(http:\/\/127\.0\.0\.1:4173\/|data:|blob:)/.test(req.url())) errors.push(req.url());
  });
  await page.setViewportSize({ width: 1366, height: 768 });
  const opening = await visit(page, 0);
  expect(opening.paused).toBe(true);
  expect(opening.zoom).toBeGreaterThan(34);
  expect(opening.glyphCount).toBeGreaterThanOrEqual(9000);
  expect(opening.glyphCount).toBeLessThanOrEqual(15000);
  expect(opening.rendererMode).toBe('webgl2');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('nav,section,.code-panel,.stage-opening-word')).toHaveCount(0);
  await expect(page.locator('.hud-progress span')).toHaveCount(9);
  await expect(page.locator('main')).not.toContainText('[REPLACE');
  await expect(page.locator('.stage-hud')).toContainText('languages 116');
  const first = await page.screenshot();
  for (const [time, phase] of [
    [2, 'pullback'],
    [3, 'pullback'],
    [4, 'reveal'],
    [5.5, 'portrait'],
    [6.2, 'portrait'],
    [17.4, 'return'],
    [18.5, 'forever'],
    [19.5, 'forever'],
    [21, 'home'],
    [22.5, 'home'],
    [23.9, 'home'],
  ] as const) {
    const s = await visit(page, time);
    expect(s.phase).toBe(phase);
    if (time === 19.5) await expect(page.locator('.stage-beat-wrap')).toHaveCSS('opacity', '1');
    if (time === 23.9) expect(s.zoom).toBeCloseTo(opening.zoom, 3);
  }
  await visit(page, 24);
  expect((await page.screenshot()).equals(first)).toBeTruthy();
  for (const [time, id] of [
    [8, 'ja-006'],
    [10, 'hi-008'],
    [12, 'es-003'],
    [14, 'fr-002'],
    [14.9, 'ar-010'],
    [16, 'bn-009'],
  ] as const) {
    const s = await visit(page, time);
    expect(s.spotPayload?.id).toBe(id);
    expect(s.zoom).toBeGreaterThan(3);
    expect(Math.abs(s.spot.x - 683)).toBeLessThan(185);
    expect(Math.abs(s.spot.y - 384)).toBeLessThan(180);
    await expect(page.locator('.phrase-card')).toBeInViewport();
  }
  const { spot } = await snapshot(page);
  await page.mouse.click(spot.x, spot.y);
  await expect.poll(async () => (await snapshot(page)).cardPinned).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await snapshot(page)).cardVisible).toBe(false);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await snapshot(page)).seqTime).toBe(16.5);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await snapshot(page)).seqTime).toBe(16);
  await page.keyboard.press('r');
  await expect.poll(async () => (await snapshot(page)).seqTime).toBe(0);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await snapshot(page)).seqTime).toBeGreaterThan(0);
  await page.keyboard.press('Space');
  expect((await snapshot(page)).paused).toBe(true);
  expect(errors).toEqual([]);
});

test('reduced motion keeps a still portrait and suppresses pulses', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await visit(page, 19.54)).toMatchObject({ zoom: 1, beatPulse: 0 });
  await expect(page.locator('.stage-beat-line')).toHaveCSS('transform', 'none');
  expect(await visit(page, 10)).toMatchObject({ zoom: 1, cardVisible: false });
});

test('Canvas fallback, touch and narrow-screen bounds', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, ...args: unknown[]) {
        return kind === 'webgl2' ? null : Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  const s = await visit(page, 10);
  expect(s.rendererMode).toBe('canvas2d');
  expect(s.cardVisible).toBe(true);
  await page.touchscreen.tap(s.spot.x, s.spot.y);
  await expect.poll(async () => (await snapshot(page)).spot.manual).toBe(true);
  await expect(page.locator('.phrase-card')).toBeInViewport({ ratio: 1 });
  await page.close();
});
