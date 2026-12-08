import { expect, test, type Page } from '@playwright/test';

/**
 * Coders Assemble campaign E2E:
 * Intro -> nexus-01 (3 keys -> Result) -> nexus-02 (Patch Nodes -> Ending).
 * Teleports keep the test fast while still exercising the real scene rules.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    // Static preview has no /api/neural endpoint (dev middleware / Vercel-only);
    // NEURAL falls back to authored lines by design — that 404 is expected here.
    if (message.location().url.includes('/api/neural')) return;
    errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function levelId(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Game')?.levelDef?.id ?? null;
  });
}

async function teleportToGoal(page: Page): Promise<void> {
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
}

async function teleportToKey(page: Page, index: number): Promise<void> {
  await page.evaluate((i) => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const key = scene.groups.keys.getChildren()[i];
    scene.player.body.reset(key.x, key.y);
  }, index);
}

test('campaign: nexus-01 keys, nexus-02 patch bridge, ending, result', async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  expect(await activeScenes(page)).toContain('Title');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  // First card is nexus-01; Enter plays the opening Intro first.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  expect(await activeScenes(page)).toContain('Intro');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  expect(await activeScenes(page)).toContain('Game');
  expect(await activeScenes(page)).toContain('Hud');
  expect(await levelId(page)).toBe('nexus-01');

  // Locked: touching the campus relay with 0/3 keys must not finish the level.
  await teleportToGoal(page);
  await page.waitForTimeout(800);
  expect(await activeScenes(page)).toContain('Game');
  expect(await activeScenes(page)).not.toContain('Ending');
  expect(await activeScenes(page)).not.toContain('Result');

  // Collect all three security keys (group shrinks as keys are collected).
  for (let i = 0; i < 3; i++) {
    await teleportToKey(page, 0);
    await page.waitForTimeout(450);
  }
  const keysText = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Hud').keysText.text as string;
  });
  expect(keysText).toContain('3/3');

  // Level 1 unlocks level 2 and hands off to the Result screen (not Ending).
  await teleportToGoal(page);
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
  const unlock = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return save?.unlocked ?? [];
  });
  expect(unlock).toContain('nexus-02');

  // Next -> nexus-02.
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === 'nexus-02';
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(600);
  expect(await levelId(page)).toBe('nexus-02');

  // Both campaign Patch Nodes (by link id — sequence nodes also live here)
  // must repair their linked bridge.
  for (const link of ['relay-bridge', 'core-bridge']) {
    await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const node = scene.groups.patchNodes.getChildren().find((n: any) => n.linkId === linkId);
      scene.player.body.reset(node.x, node.y - 22);
    }, link);
    await page.waitForTimeout(350);
    await page.keyboard.press('e');
    await page.waitForTimeout(450);

    const state = await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const bridges = scene.groups.bridges
        .getChildren()
        .filter((bridge: any) => bridge.linkId === linkId);
      return {
        repaired: scene.groups.patchNodes
          .getChildren()
          .some((node: any) => node.linkId === linkId && node.repaired),
        bridgeEnabled: bridges.length > 0 && bridges.every((bridge: any) => bridge.body.enable),
      };
    }, link);
    expect(state.repaired).toBe(true);
    expect(state.bridgeEnabled).toBe(true);
  }

  // Level 2 is no longer the finale: the core hands off to nexus-03.
  await teleportToGoal(page);
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
  const unlock3 = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return save?.unlocked ?? [];
  });
  expect(unlock3).toContain('nexus-03');

  // Next -> nexus-03 boss finale: shift (phase 2), patch arena nodes
  // (phase 3), collect the keys, then the Core plays the Ending.
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === 'nexus-03';
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(600);
  await page.keyboard.press('q'); // CODE SHIFT -> boss phase 2
  await page.waitForTimeout(400);
  for (const link of ['boss-a', 'boss-b']) {
    await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const node = scene.groups.patchNodes.getChildren().find((n: any) => n.linkId === linkId);
      scene.player.body.reset(node.x, node.y - 22);
    }, link);
    await page.waitForTimeout(350);
    await page.keyboard.press('e');
    await page.waitForTimeout(500);
  }
  for (let i = 0; i < 3; i++) {
    await teleportToKey(page, 0);
    await page.waitForTimeout(450);
  }
  await teleportToGoal(page);
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Ending'),
    null,
    { timeout: 8000 },
  );

  // Skip through every stage to the Result screen.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const ending = game.scene.getScene('Ending');
    for (let i = 0; i < 8; i++) ending.next();
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  expect(errors, errors.join('\n')).toEqual([]);
});
