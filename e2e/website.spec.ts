import { test, expect } from '@playwright/test';

/**
 * E2E smoke suite. Start docker-compose + server + client before running:
 *   npm run dev:all  (or see docs/SETUP.md)
 */
test.describe('public website', () => {
  test('home page loads with hero and navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByText('The Gir Retreat').first()).toBeVisible();
    await expect(page.locator('h1')).toContainText(/forest/i);
  });

  test('hero map shifts left as copy enters from the right without overlap', async ({ page }) => {
    await page.addInitScript(() => window.sessionStorage.setItem('gir-intro-played', '1'));
    await page.goto('/');

    const heroCopy = page.locator('.hero-copy');
    const heroMap = page.locator('.hero-map');
    await expect(heroCopy).toBeHidden();
    const initialMapBox = await heroMap.boundingBox();

    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5));
    await expect(heroCopy).toBeVisible();
    const finalMapBox = await heroMap.boundingBox();
    const copyBox = await heroCopy.boundingBox();
    const viewportWidth = page.viewportSize()?.width ?? 1280;

    expect(initialMapBox).not.toBeNull();
    expect(finalMapBox).not.toBeNull();
    expect(copyBox).not.toBeNull();
    expect(finalMapBox!.x + finalMapBox!.width / 2).toBeLessThan(initialMapBox!.x + initialMapBox!.width / 2 - viewportWidth * 0.1);
    if (viewportWidth < 768) {
      expect(finalMapBox!.y + finalMapBox!.height).toBeLessThanOrEqual(copyBox!.y);
    } else {
      expect(finalMapBox!.x + finalMapBox!.width).toBeLessThanOrEqual(copyBox!.x);
    }
  });

  test('the retreat image gallery keeps rotating on hover', async ({ page }) => {
    await page.addInitScript(() => window.sessionStorage.setItem('gir-intro-played', '1'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');

    const gallery = page.getByRole('region', { name: 'Retreat photo gallery' });
    await gallery.scrollIntoViewIfNeeded();
    const track = gallery.getByTestId('room-image-orbit-track');
    const pins = gallery.locator('iframe');
    await expect(pins).toHaveCount(4);
    await expect(pins.nth(0)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=870883646694972158');
    await expect(pins.nth(1)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=1039979738974561392');
    await expect(pins.nth(2)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=1113092864253702047');
    await expect(pins.nth(3)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=1052997956639705155');
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await gallery.hover();
    await expect(track).toHaveCSS('animation-play-state', 'running');
  });

  test('the experience teaser uses the provided Pinterest embed', async ({ page }) => {
    await page.addInitScript(() => window.sessionStorage.setItem('gir-intro-played', '1'));
    await page.goto('/');

    const pinterestEmbed = page.locator('iframe[title="Gir forest safari inspiration on Pinterest"]');
    await pinterestEmbed.scrollIntoViewIfNeeded();
    await expect(pinterestEmbed).toHaveAttribute(
      'src',
      'https://assets.pinterest.com/ext/embed.html?id=787496684877744298',
    );
    await expect(pinterestEmbed).toBeVisible();
  });

  test('rooms page shows image-backed previews when the API is unavailable', async ({ page }) => {
    await page.route('**/api/v1/rooms', (route) => route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, error: { code: 'INTERNAL_ERROR' } }),
    }));
    await page.goto('/rooms');
    await expect(page.locator('h1')).toContainText(/Rooms/i);
    await expect(page.getByText('Verandah Room').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Preview listing').first()).toBeVisible();
    const cover = page.locator('article img').first();
    await expect(cover).toHaveAttribute('src', '/images/room-1.jpg');
    await expect.poll(() => cover.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const royalLionCard = page.locator('article').filter({ hasText: 'Royal Lion Villa' });
    await expect(royalLionCard.locator('iframe')).toHaveAttribute(
      'src',
      'https://assets.pinterest.com/ext/embed.html?id=690598924139417234',
    );
    await page.getByRole('link', { name: 'View Details' }).first().click();
    await expect(page.getByRole('heading', { name: 'Verandah Room' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Enquire about this room' })).toBeVisible();
  });

  test('home stay section shows Pinterest room embeds and local previews when the API is unavailable', async ({ page }) => {
    await page.addInitScript(() => window.sessionStorage.setItem('gir-intro-played', '1'));
    await page.route('**/api/v1/rooms', (route) => route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, error: { code: 'INTERNAL_ERROR' } }),
    }));
    await page.goto('/');

    const roomTitle = page.getByRole('heading', { name: 'Verandah Room' });
    await roomTitle.scrollIntoViewIfNeeded();
    await expect(roomTitle).toBeVisible();
    await expect(page.getByText('Preview listing').first()).toBeVisible();
    const accommodation = page.getByRole('heading', { name: 'Rooms that open to the wild' }).locator('xpath=ancestor::section');
    const pins = accommodation.locator('iframe');
    await expect(pins).toHaveCount(3);
    await expect(pins.nth(0)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=91057223713102048');
    await expect(pins.nth(1)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=1083608360360325213');
    await expect(pins.nth(2)).toHaveAttribute('src', 'https://assets.pinterest.com/ext/embed.html?id=779474648059918245');
  });

  test('navigation works on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    const mobileNavigation = page.getByRole('navigation');
    await expect(mobileNavigation.getByRole('link', { name: 'Dining' })).toBeVisible();
    await mobileNavigation.getByRole('link', { name: 'Dining' }).click();
    await expect(page.locator('h1')).toContainText(/forest|dining|table/i);
  });

  test('no horizontal overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('404 page renders for unknown routes', async ({ page }) => {
    await page.goto('/definitely-not-a-page');
    await expect(page.getByText('404')).toBeVisible();
  });
});

test.describe('enquiry form', () => {
  test('contact form validates and submits', async ({ page }) => {
    await page.goto('/contact');
    await page.getByPlaceholder('Your full name').fill('E2E Tester');
    await page.getByPlaceholder('you@example.com').first().fill('e2e@example.com');
    await page.getByPlaceholder(/Tell us about your plans/).fill('This is an automated end-to-end test enquiry.');
    await page.getByRole('button', { name: /Send Enquiry/ }).click();
    await expect(page.getByText('Enquiry received')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/ENQ-/)).toBeVisible();
  });
});

test.describe('booking journey', () => {
  test('guest can walk steps 1-3 and see the summary', async ({ page }) => {
    await page.goto('/booking');
    // Step 1
    await expect(page.getByText('When will you join us?')).toBeVisible();
    await page.getByRole('button', { name: /Search Availability/ }).click();
    // Step 2 — availability from live inventory
    await expect(page.getByText(/Available for/)).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Select' }).first().click();
    // Step 3 — guest details
    await page.getByPlaceholder('Guest name as on ID').fill('E2E Guest');
    await page.getByPlaceholder('you@example.com').fill('booking-e2e@example.com');
    await page.getByPlaceholder('+91 ...').fill('+91-9876543210');
    await page.getByRole('button', { name: /Review & Pay/ }).click();
    // Step 4 — summary visible (payment itself needs Razorpay keys; covered by API tests)
    await expect(page.getByText('Booking summary')).toBeVisible();
    await expect(page.getByText(/Total/)).toBeVisible();
  });
});

test.describe('admin', () => {
  test('admin routes require login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByText('Hotel Administration')).toBeVisible({ timeout: 15000 });
  });
});
