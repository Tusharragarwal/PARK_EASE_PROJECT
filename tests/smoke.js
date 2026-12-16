const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8000';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    const res = await page.goto(base);
    if (res.status() !== 200) throw new Error('Home page status ' + res.status());
    const d = new Date(Date.now() + 2 * 86400000);
    await page.fill('#date', new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
    await page.fill('#hours', '3');
    await page.click('#search button');
    await page.click('#results .card button >> nth=0');
    await page.click('#slots button.free >> nth=2');
    await page.fill('#cname', 'Smoke Tester');
    await page.fill('#plate', 'TN01SM0001');
    await page.click('#confirm');
    await page.waitForFunction(() => document.getElementById('msg').textContent.startsWith('Confirmed'), null, { timeout: 5000 });
    if (errors.length) throw new Error('JS exceptions: ' + errors.join('; '));
    console.log('SMOKE PASS: reservation confirmed, no JS exceptions');
  } catch (e) {
    console.log('SMOKE FAIL: ' + e.message + (errors.length ? ' | JS exceptions: ' + errors.join('; ') : ''));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();