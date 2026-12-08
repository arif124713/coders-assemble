import { test, type Page } from '@playwright/test';

async function boot(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(800);
}

async function scene(page: Page, key: string): Promise<any> {
  return page.evaluate((k) => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene(k);
  }, key);
}

async function teleport(page: Page, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ x, y }) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const gameScene = game.scene.getScene('Game');
      gameScene.player.body.reset(x, y);
    },
    { x, y },
  );
  await page.waitForTimeout(600);
}

test('capture campaign screens', async ({ page }) => {
  await boot(page);
  await page.screenshot({ path: 'test-results/shot-title.png' });

  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/shot-levelselect.png' });

  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/shot-intro-early.png' });
  await page.waitForTimeout(9000);
  await page.screenshot({ path: 'test-results/shot-intro-late.png' });

  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/shot-game1-start.png' });

  const node1 = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    const node = gameScene.groups.patchNodes.getChildren()[0];
    return { x: node.x, y: node.y };
  });
  await teleport(page, node1.x - 32, node1.y - 24);
  await page.screenshot({ path: 'test-results/shot-game1-patch-prompt.png' });
  await page.keyboard.press('e');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/shot-game1-patched.png' });

  await teleport(page, 16 * 32, 14 * 32);
  await page.screenshot({ path: 'test-results/shot-game1-bridge.png' });

  // Locked relay.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    gameScene.player.body.reset(gameScene.level.goal.x, gameScene.level.goal.y - 30);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/shot-game1-locked.png' });

  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const gameScene = game.scene.getScene('Game');
      const key = gameScene.groups.keys.getChildren()[0];
      if (key) gameScene.player.body.reset(key.x, key.y);
    });
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'test-results/shot-game1-keys.png' });

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    gameScene.player.body.reset(gameScene.level.goal.x, gameScene.level.goal.y - 30);
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/shot-result-level1.png' });

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const gameScene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && gameScene?.levelDef?.id === 'nexus-02';
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/shot-game2-start.png' });

  const nodes: Array<{ x: number; y: number; link: string }> = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    return gameScene.groups.patchNodes.getChildren().map((node: any) => ({
      x: node.x,
      y: node.y,
      link: node.linkId as string,
    }));
  });
  const byLink = (link: string) => nodes.find((n) => n.link === link) ?? nodes[0];
  const relayNode = byLink('relay-bridge');
  const coreNode = byLink('core-bridge');
  await teleport(page, relayNode.x, relayNode.y - 24);
  await page.screenshot({ path: 'test-results/shot-game2-patch1.png' });
  await page.keyboard.press('e');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/shot-game2-bridge1.png' });

  await teleport(page, coreNode.x - 20, coreNode.y - 24);
  await page.screenshot({ path: 'test-results/shot-game2-patch2.png' });
  await page.keyboard.press('e');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/shot-game2-bridge2.png' });

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    gameScene.player.body.reset(gameScene.level.goal.x, gameScene.level.goal.y - 30);
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
  await page.screenshot({ path: 'test-results/shot-result-level2.png' });

  // Level 3 boss finale: shift, patch arena nodes, keys, core -> Ending.
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-03';
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(1600);
  await page.screenshot({ path: 'test-results/shot-game3-boss.png' });
  await page.keyboard.press('q');
  await page.waitForTimeout(500);
  for (const link of ['boss-a', 'boss-b']) {
    await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const gameScene = game.scene.getScene('Game');
      const node = gameScene.groups.patchNodes.getChildren().find((n: any) => n.linkId === linkId);
      gameScene.player.body.reset(node.x, node.y - 22);
    }, link);
    await page.waitForTimeout(400);
    await page.keyboard.press('e');
    await page.waitForTimeout(550);
  }
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const gameScene = game.scene.getScene('Game');
      const key = gameScene.groups.keys.getChildren()[0];
      if (key) gameScene.player.body.reset(key.x, key.y);
    });
    await page.waitForTimeout(450);
  }
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gameScene = game.scene.getScene('Game');
    gameScene.player.body.reset(gameScene.level.goal.x, gameScene.level.goal.y - 30);
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Ending'),
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'test-results/shot-ending-1.png' });
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const ending = game.scene.getScene('Ending');
    ending.next();
    ending.next();
    ending.next();
  });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: 'test-results/shot-ending-assemble.png' });
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const ending = game.scene.getScene('Ending');
    for (let i = 0; i < 6; i++) ending.next();
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/shot-result-final.png' });
  console.log('scene module loaded', Boolean(await scene(page, 'Result')));
});
