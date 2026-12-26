/**
 * Start every page of a test browser on the plain dashboard.
 *
 * The app opens on the 3D lab. These suites test the screens behind it, and
 * were written against the dashboard, so they ask for it the way a person
 * would: with the setting on the Appearance screen. The lab has a suite of its
 * own, scripts/lab-test.mjs.
 */
export function startOnDashboard(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const ctx = await newContext(options);
    await ctx.addInitScript(() => {
      try {
        const saved = JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}');
        if (!saved.home) localStorage.setItem('thesis-lab-prefs', JSON.stringify({ ...saved, home: 'dashboard' }));
      } catch {
        // a page with no storage of its own, such as about:blank
      }
    });
    return ctx;
  };
  return browser;
}
