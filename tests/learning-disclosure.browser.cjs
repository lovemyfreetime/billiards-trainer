const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const url = process.env.TRAINER_TEST_URL || 'http://127.0.0.1:8871/?train=1';
  const server = process.env.TRAINER_TEST_URL ? null : spawn(process.execPath, ['tests/range-server.cjs', '8871']);
  let browser;
  try {
    if (server) await new Promise((resolve, reject) => {
      server.stdout.once('data', resolve);
      server.once('error', reject);
      server.once('exit', code => reject(new Error(`Test server exited with ${code}`)));
    });
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
      args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    });
    for (const [width, height, isMobile] of [[1366, 768, false], [844, 390, true]]) {
      for (const threeD of [false, true]) {
        const context = await browser.newContext({
          viewport: { width, height }, screen: { width, height }, isMobile, hasTouch: isMobile,
          serviceWorkers: 'block',
          userAgent: isMobile ? 'Mozilla/5.0 (Linux; Android 16; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36' : undefined,
        });
        try {
          const page = await context.newPage();
          await page.goto(url);
          await page.waitForFunction(() => window.billiardsLearningPanel && window.billiardsMenuReady);
          if (await page.evaluate(() => Billiards3D.active) !== threeD) {
            await page.locator('#table3DToggle').click();
            await page.waitForFunction(active => Billiards3D.active === active, threeD);
          }
          const tools = page.locator('#phoneControls');
          const learning = page.getByRole('button', { name: 'Learning', exact: true });
          const learningBody = page.locator('#learningBody');
          const peek = () => page.evaluate(() => {
            const { topicId, src, time, paused } = billiardsPoolGuide.getPlaybackState();
            return { topicId, src, time, paused };
          });
          const clickGlyph = async () => {
            const { width, height } = await learning.boundingBox();
            const options = { position: { x: width - 12, y: height / 2 } };
            if (isMobile) await learning.tap(options);
            else await learning.click(options);
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
          };
          async function checkExpanded(expanded) {
            assert.equal(await tools.getAttribute('aria-expanded'), 'true', 'Learning must leave Tools open');
            assert.equal(await learning.getAttribute('aria-expanded'), String(expanded), 'The Learning heading must reflect its own state');
            assert.equal(await learningBody.isVisible(), expanded, 'Only the Learning content should expand or collapse');
          }
          await tools.click();
          await checkExpanded(false);
          await clickGlyph();
          await checkExpanded(true);
          await page.evaluate(() => billiardsPoolGuide.pause());
          const playback = await peek();
          await clickGlyph();
          await checkExpanded(false);
          assert.equal(await page.locator('#learningMiniPlayer').isVisible(), false, 'Collapse does not switch to the mini player');
          await tools.click();
          assert.equal(await tools.getAttribute('aria-expanded'), 'false');
          await tools.click();
          await checkExpanded(false);
          await clickGlyph();
          await checkExpanded(true);
          assert.deepEqual(await peek(), playback, 'Reopening Learning preserves the lesson and paused position');
          await tools.click();
          assert.equal(await tools.getAttribute('aria-expanded'), 'false');
          await tools.click();
          await checkExpanded(true);
          await page.locator('#learningReturnToTable').click();
          assert.equal(await tools.getAttribute('aria-expanded'), 'false', 'Return to Table still closes Tools');
          await page.locator('#learningMiniPlayer').waitFor();
          await tools.click();
          await checkExpanded(true);
          assert.deepEqual(await peek(), playback, 'The mini player keeps the paused lesson');
          await page.getByRole('button', { name: 'Capture', exact: true }).click();
          await checkExpanded(false);
          await tools.click();
          await tools.click();
          await checkExpanded(false);
          assert.equal(await page.getByRole('button', { name: 'Capture', exact: true }).getAttribute('aria-expanded'), 'true', 'Learning must not replace the last open Tools section');
          console.log(`${width}x${height} ${threeD ? '3D' : '2D'}: Learning +/−, Tools reopen, and lesson continuity passed`);
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser?.close();
    server?.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
