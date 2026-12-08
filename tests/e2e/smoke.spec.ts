import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They prove the built game boots, reaches a level, survives input, completes
 * a level, unlocks the next one, and starts it — all without a runtime error.
 *
 *   npx playwright install chromium
 *   npm run test:e2e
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

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  // Coders Assemble: first entry into nexus-01 plays the skippable Intro.
  if ((await activeScenes(page)).includes('Intro')) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
  }

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

test('boots, starts nexus-01, and survives movement input', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('pause, resume, and restart work in nexus-01', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  // Pause overlay.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect(await activeScenes(page)).toContain('Pause');

  // Resume back into the same level.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect(await activeScenes(page)).toContain('Game');
  expect(await activeScenes(page)).not.toContain('Pause');

  const start = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return { x: scene.player.x as number, y: scene.player.y as number, id: scene.levelDef.id as string };
  });

  // Move, then restart with R: the level id stays the same and the player
  // returns to the authored spawn instead of keeping the moved position.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowRight');
  const moved = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Game').player.x as number;
  });
  expect(moved).toBeGreaterThan(start.x + 20);

  await page.keyboard.press('r');
  await page.waitForTimeout(700);
  const restarted = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return { x: scene.player.x as number, y: scene.player.y as number, id: scene.levelDef.id as string };
  });
  expect(restarted.id).toBe(start.id);
  expect(Math.abs(restarted.x - start.x)).toBeLessThan(8);
  expect(Math.abs(restarted.y - start.y)).toBeLessThan(8);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('nexus-02 Safe Commit checkpoint respawns and keeps repaired bridges', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  // Unlock all, then choose the second campaign card (nexus-02).
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(800);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  expect(await activeScenes(page)).toContain('Game');
  expect(await levelId(page)).toBe('nexus-02');

  // Repair the first bridge before activating the checkpoint, so we can prove
  // that a checkpoint respawn keeps the repaired world instead of restarting.
  const link = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const node = scene.groups.patchNodes.getChildren()[0];
    scene.player.body.reset(node.x, node.y - 22);
    return node.linkId as string;
  });
  await page.waitForTimeout(350);
  await page.keyboard.press('e');
  await page.waitForTimeout(450);

  const bridgeRepaired = await page.evaluate((bridgeLink) => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return scene.groups.bridges
      .getChildren()
      .filter((bridge: any) => bridge.linkId === bridgeLink)
      .every((bridge: any) => bridge.body.enable);
  }, link);
  expect(bridgeRepaired).toBe(true);

  const checkpoint = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    // A patrol walker lives near the terminal. Remove enemies so this test
    // measures checkpoint respawn, not an unrelated contact death.
    scene.groups.enemies.clear(true, true);
    const cp = scene.groups.checkpoints.getChildren()[0];
    scene.player.body.reset(cp.x, cp.y - 40);
    return {
      x: cp.x as number,
      y: cp.y as number,
      lives: (game.scene.getScene('Hud').livesText.text as string).match(/♥/g)?.length ?? 0,
    };
  });
  await page.waitForTimeout(500);

  const armed = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return {
      activated: scene.groups.checkpoints.getChildren()[0].activated as boolean,
      respawnPoint: Boolean(scene.respawnPoint),
    };
  });
  expect(armed.activated).toBe(true);
  expect(armed.respawnPoint).toBe(true);

  // Fall out of the world. A checkpoint death must respawn in the same scene.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.player.x, scene.level.heightPx + 300);
  });
  await page.waitForTimeout(1600);

  const after = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const hud = game.scene.getScene('Hud');
    return {
      gameActive: game.scene.isActive('Game') as boolean,
      dead: scene.player.dead as boolean,
      x: scene.player.x as number,
      y: scene.player.y as number,
      heightPx: scene.level.heightPx as number,
      lives: hud.livesText.text as string,
      bridgeStillOn: scene.groups.bridges
        .getChildren()
        .filter((bridge: any) => bridge.linkId === 'relay-bridge')
        .every((bridge: any) => bridge.body.enable),
    };
  });

  expect(after.gameActive).toBe(true);
  expect(after.dead).toBe(false);
  expect(Math.abs(after.x - checkpoint.x)).toBeLessThan(80);
  expect(after.y).toBeLessThan(after.heightPx);
  expect((after.lives.match(/♥/g) ?? []).length).toBe(checkpoint.lives - 1);
  expect(after.bridgeStillOn).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 and Enter starts the next level', async ({ page }) => {
  const errors = collectErrors(page);
  // nexus-01/02/03 are the first three cards; U unlocks all (also
  // regression-tests the LevelSelect restart reset), then move to starter 1-1.
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(600);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  expect(await activeScenes(page)).toContain('Game');
  expect(await activeScenes(page)).toContain('Hud');

  // Move the player onto the goal instead of playing the whole level. This
  // tests the completion -> save -> next-level path without a long input
  // sequence that would be brittle.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('corruption surge fires once at 3/3 keys and gameplay continues', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter'); // nexus-01 via intro
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter'); // skip intro
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );

  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const key = scene.groups.keys.getChildren()[0];
      scene.player.body.reset(key.x, key.y);
    });
    await page.waitForTimeout(500);
  }

  const state = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return {
      surgePlayed: scene.surgePlayed as boolean,
      keys: game.scene.getScene('Hud').keysText.text as string,
      dead: scene.player.dead as boolean,
    };
  });
  expect(state.surgePlayed).toBe(true);
  expect(state.keys).toContain('3/3');
  expect(state.dead).toBe(false);
  expect(await activeScenes(page)).toContain('Game');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('game boots and plays with all audio requests blocked (missing assets)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*.wav', (r) => r.abort());
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('Game'),
    null,
    { timeout: 10000 },
  );
  await page.keyboard.down('d');
  await page.waitForTimeout(400);
  await page.keyboard.up('d');
  expect(await activeScenes(page)).toContain('Game');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('small viewport keeps the canvas fitted and the game playable', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 450 });
  const errors = collectErrors(page);
  await bootToTitle(page);
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeLessThanOrEqual(800);
  expect(box!.height).toBeLessThanOrEqual(450);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  expect(await activeScenes(page)).toContain('LevelSelect');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('NEURAL dialogue replacement leaves exactly one panel', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );

  const toNeural = (away: boolean) =>
    page.evaluate((awayFromNpc) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const npc = scene.groups.npcs.getChildren().find((n: any) => n.npcName === 'NEURAL');
      if (awayFromNpc) scene.player.body.reset(80, scene.player.y);
      else scene.player.body.reset(npc.x, npc.y - 10);
    }, away);

  await toNeural(false);
  await page.waitForTimeout(1800); // talk cooldown elapses near NPC
  await toNeural(true);
  await page.waitForTimeout(1600);
  await toNeural(false);
  await page.waitForTimeout(900);

  const state = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const npc = scene.groups.npcs.getChildren().find((n: any) => n.npcName === 'NEURAL');
    const containers = scene.children.list.filter((o: any) => o.type === 'Container');
    return {
      containers: containers.length,
      hasPanel: Boolean(npc.dialogue?.bodyText),
      emitterActive: Boolean(scene.burstEmitter?.active),
    };
  });
  expect(state.containers).toBeLessThanOrEqual(1);
  expect(state.hasPanel).toBe(true);
  expect(state.emitterActive).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('reduced motion toggled in pause calms ambient tweens on resume', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );
  await page.waitForTimeout(800);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  expect(await activeScenes(page)).toContain('Pause');

  const box = await page.locator('canvas').boundingBox();
  await page.mouse.click(box!.x + (box!.width * 480) / 960, box!.y + (box!.height * 412) / 540);
  await page.waitForTimeout(400);
  const stored = await page.evaluate(() => localStorage.getItem('decodify.reduced-motion.v1'));
  expect(stored).toBe('1');

  await page.keyboard.press('Escape'); // resume applies the setting
  await page.waitForTimeout(600);
  expect(await activeScenes(page)).toContain('Game');

  const calmed = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const list = game.registry.get('decodify.ambientTweens') as any[] | undefined;
    if (!Array.isArray(list) || list.length === 0) return false;
    return list.every((t) => (typeof t.isPlaying === 'function' ? !t.isPlaying() : !t.isPlaying));
  });
  expect(calmed).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('CODE SHIFT toggles debug platforms and hazards together', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );

  const state = () =>
    page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return {
        debug: scene.codeShift.debug as boolean,
        platformOn: scene.groups.debugPlatforms.getChildren()[0].body.enable as boolean,
        hazardOn: scene.groups.debugHazards.getChildren()[0].body.enable as boolean,
      };
    });
  expect(await state()).toEqual({ debug: false, platformOn: false, hazardOn: true });

  // Stand over the hidden platform and shift: it becomes solid, hazard off.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const p = scene.groups.debugPlatforms.getChildren()[0];
    scene.player.body.reset(p.x, p.y - 60);
  });
  await page.keyboard.press('q');
  await page.waitForTimeout(600);
  expect(await state()).toEqual({ debug: true, platformOn: true, hazardOn: false });

  // Shifting back while standing on top is allowed (edge contact != embedded).
  await page.keyboard.press('q');
  await page.waitForTimeout(600);
  expect(await state()).toEqual({ debug: false, platformOn: false, hazardOn: true });
  expect(errors, errors.join('\n')).toEqual([]);
});

test('sequence lock resets on wrong order and timed bridge expires/reactivates', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-02';
    },
    null,
    { timeout: 10000 },
  );

  const patch = async (link: string) => {
    await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const node = scene.groups.patchNodes.getChildren().find((n: any) => n.linkId === linkId);
      scene.player.body.reset(node.x, node.y - 22);
    }, link);
    await page.waitForTimeout(400);
    await page.keyboard.press('e');
    await page.waitForTimeout(600);
  };
  const seqState = () =>
    page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const timed = scene.groups.timedBridges.getChildren()[0];
      return {
        progress: scene.sequenceLock.progress as number,
        completed: scene.sequenceLock.completed as boolean,
        timedOnline: timed.online as boolean,
      };
    });

  // Wrong order first (B before A): chain resets, node visually resets.
  await patch('seq-b');
  expect((await seqState()).progress).toBe(0);
  const bRepaired = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return scene.groups.patchNodes.getChildren().find((n: any) => n.linkId === 'seq-b').repaired as boolean;
  });
  expect(bRepaired).toBe(false);

  await patch('seq-a');
  await patch('seq-b');
  expect((await seqState()).progress).toBe(2);
  await patch('seq-c');
  expect(await seqState()).toMatchObject({ completed: true, timedOnline: true });

  // Force the countdown past expiry with the player clear of the bridge.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const timed = scene.groups.timedBridges.getChildren()[0];
    timed.timer.expiresAt = scene.time.now - 1;
    scene.player.body.reset(200, 200);
  });
  await page.waitForTimeout(900);
  expect((await seqState()).timedOnline).toBe(false);

  // Pressing a completed sequence node reactivates the timed bridge.
  await patch('seq-c');
  expect((await seqState()).timedOnline).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('ROOT-0 boss: shift opens phase 2, patches open phase 3, keys finish', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-03';
    },
    null,
    { timeout: 10000 },
  );
  const bossState = () =>
    page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return { phase: scene.boss?.phase ?? null, defeated: scene.boss?.defeated ?? null };
    });
  expect((await bossState()).phase).toBe(1);

  // Phase 2 via first CODE SHIFT (player at spawn, not embedded).
  await page.keyboard.press('q');
  await page.waitForTimeout(500);
  expect((await bossState()).phase).toBe(2);

  // Patch both arena nodes (teleport in tests only) -> Phase 3.
  for (const link of ['boss-a', 'boss-b']) {
    await page.evaluate((linkId) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const node = scene.groups.patchNodes.getChildren().find((n: any) => n.linkId === linkId);
      scene.player.body.reset(node.x, node.y - 22);
    }, link);
    await page.waitForTimeout(400);
    await page.keyboard.press('e');
    await page.waitForTimeout(600);
  }
  expect((await bossState()).phase).toBe(3);

  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const key = scene.groups.keys.getChildren()[0];
      scene.player.body.reset(key.x, key.y);
    });
    await page.waitForTimeout(500);
  }

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Ending') || scene?.boss?.defeated === true;
    },
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Ending'),
    null,
    { timeout: 10000 },
  );
  expect(errors, errors.join('\n')).toEqual([]);
});

test('results screen carries time/deaths/keys/patches/rank stats', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const key = scene.groups.keys.getChildren()[0];
      scene.player.body.reset(key.x, key.y);
    });
    await page.waitForTimeout(450);
  }
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 10000 },
  );
  const stats = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const r = game.scene.getScene('Result').result;
    return {
      rank: r.rank as string,
      timeMs: r.timeMs as number,
      deaths: r.deaths as number,
      keysCollected: r.keysCollected as number,
      patchesRepaired: r.patchesRepaired as number,
      secrets: r.secrets as number,
    };
  });
  expect(['S', 'A', 'B', 'C']).toContain(stats.rank);
  expect(stats.timeMs).toBeGreaterThan(0);
  expect(stats.deaths).toBe(0);
  expect(stats.keysCollected).toBe(3);
  expect(stats.patchesRepaired).toBe(0);
  expect(stats.secrets).toBe(0);
  const texts = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const out: string[] = [];
    const walk = (list: any[]) =>
      list.forEach((o: any) => {
        if (o.type === 'Text' && o.text) out.push(o.text);
        if (o.list) walk(o.list);
      });
    walk(scene.children.list);
    return out.join(' | ');
  });
  expect(texts).toContain('RANK');
  expect(texts).toContain('Keys');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('NEURAL context carries progress and HUD reports OFFLINE in preview', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === 'nexus-01';
    },
    null,
    { timeout: 10000 },
  );
  await page.waitForTimeout(1500); // level_start fetch fails fast in static preview
  const state = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const ctx = scene.neuralContext(['access']);
    return {
      ctxKeys: ctx.keysCollected,
      ctxDeaths: ctx.deaths,
      ctxUsage: ctx.codeShiftUsage,
      ctxHasFailures: typeof ctx.failedObstacles === 'object',
      hudStatus: game.scene.getScene('Hud').neuralText.text as string,
    };
  });
  expect(state.ctxKeys).toEqual(['access']);
  expect(state.ctxDeaths).toBe(0);
  expect(state.ctxUsage).toBe(0);
  expect(state.ctxHasFailures).toBe(true);
  expect(state.hudStatus).toContain('OFFLINE');
  expect(errors, errors.join('\n')).toEqual([]);
});
