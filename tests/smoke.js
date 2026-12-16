
const { chromium } = require('playwright');

const base = process.env.BASE_URL || 'http://localhost:8000';

(async () => {

  const browser = await chromium.launch();

  const page = await browser.newPage();

  const errors = [];

  page.on('pageerror', error => {
    errors.push(error.message);
  });

  page.on('requestfailed', request => {
    console.log(
      'REQUEST FAILED:',
      request.url(),
      request.failure()?.errorText
    );
  });

  try {

    console.log('Opening ParkEase:', base);

    const res = await page.goto(base, {
      waitUntil: 'networkidle',
      timeout: 30000
    });

    if (!res || res.status() !== 200) {
      throw new Error('Home page did not return HTTP 200');
    }

    // Wait until app.js finishes initialization
    await page.waitForFunction(() => {
      const version = document.getElementById('version');

      return version && version.textContent.trim().length > 0;
    }, null, { timeout: 15000 });

    console.log('Application initialized successfully');

    // Set booking date two days in the future
    const futureDate = new Date(
      Date.now() + 2 * 86400000
    );

    const localDate = new Date(
      futureDate.getTime() -
      futureDate.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);

    await page.fill('#date', localDate);

    await page.fill('#hours', '3');

    // Search parking
    await page.click('#search button');

    // Wait for actual parking cards
    await page.waitForSelector(
      '#results .card button',
      { state: 'visible', timeout: 15000 }
    );

    console.log('Parking facilities loaded');

    // Select first available facility
    await page.locator(
      '#results .card button:not([disabled])'
    ).first().click();

    // Wait for parking slots
    await page.waitForSelector(
      '#slots button.free',
      { state: 'visible', timeout: 10000 }
    );

    console.log('Parking slots loaded');

    // Select third available slot
    await page.locator('#slots button.free').nth(2).click();

    // Enter customer details
    await page.fill('#cname', 'Smoke Tester');

    await page.fill('#plate', 'TN01SM0001');

    // Confirm reservation
    await page.click('#confirm');

    // Verify booking confirmation
    await page.waitForFunction(() => {
      return document.getElementById('msg')
        .textContent.startsWith('Confirmed');
    }, null, { timeout: 10000 });

    if (errors.length > 0) {
      throw new Error(
        'JavaScript exceptions: ' + errors.join('; ')
      );
    }

    console.log(
      'SMOKE PASS: reservation confirmed, no JS exceptions'
    );

  } catch (error) {

    console.log('SMOKE FAIL:', error.message);

    if (errors.length) {
      console.log('JS EXCEPTIONS:', errors);
    }

    process.exitCode = 1;

  } finally {

    await browser.close();

  }

})();
