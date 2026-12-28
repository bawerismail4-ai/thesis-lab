/**
 * Start every page of a test browser on the plain dashboard.
 *
 * The app opens on the campus outside - the front door, where the whole site
 * is the formula of the drug. These suites test the screens behind it, and
 * were written against the dashboard, so they ask for it the way a person
 * would: with the setting on the Appearance screen. The campus has a suite of
 * its own in scripts/campus-test.mjs, and the lab in scripts/lab-test.mjs.
 */
export function startOnDashboard(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const ctx = await newContext(options);
    await ctx.addInitScript(() => {
      try {
        const saved = JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}');
        if (!saved.home) localStorage.setItem('thesis-lab-prefs', JSON.stringify({ ...saved, home: 'dashboard', arrive: 'work' }));
        // An app that has never been moved across to the campus is moved the
        // first time it loads, which would undo the line above. Saying the
        // move has already happened is exactly what a device that chose the
        // dashboard afterwards looks like, which is what these suites are.
        localStorage.setItem('thesis-lab-home-moved-outside', '1');
        // The app opens outside, on the campus, and you walk in. These
        // suites are about the rooms behind the sign-in screen, so they
        // start at the door - which is also what a refresh in a tab you
        // already came in by does. The walk has its own suite in
        // scripts/hall-test.mjs.
        sessionStorage.setItem('thesis-lab-inside', '1');
      } catch {
        // a page with no storage of its own, such as about:blank
      }
    });
    // Every page this context makes, however the suite asks for it.
    const newPage = ctx.newPage.bind(ctx);
    ctx.newPage = async (...a) => sameScreenIsNotAReload(await newPage(...a));
    ctx.on('page', sameScreenIsNotAReload);
    return ctx;
  };
  return browser;
}

/**
 * Asking for the screen you are already on must not reload the app.
 *
 * page.goto to the URL the page is already showing is not a no-op. Chromium
 * quietly does nothing. WebKit performs a full reload - and the key that
 * decrypts the notebook is held in memory and never written down, so a reload
 * locks the app and drops the page to the passcode screen.
 *
 * The locking is correct, and it is what really happens on an iPhone when iOS
 * throws the tab out of memory. What is not correct is a test causing it by
 * standing still. These suites were written against Chromium, where every one
 * of these calls was a no-op; under WebKit the Safari run stopped sixty-five
 * checks in, waiting for a heading on a screen that had locked itself.
 *
 * Where a reload is the point, the suites say page.reload(), and those two
 * places still do exactly that.
 */
export function sameScreenIsNotAReload(page) {
  if (page.__sameScreen) return page;
  page.__sameScreen = true;
  const goto = page.goto.bind(page);
  // Compare the addresses, not the strings. A suite run with APP_URL set to
  // http://localhost:4173 asks for '...4173#/preformulation', while the
  // browser reports '...4173/#/preformulation' - the same screen, spelt
  // differently, and a raw string compare misses every one of them.
  const same = (a, b) => {
    try {
      return new URL(a).href === new URL(b).href;
    } catch {
      return false;
    }
  };
  page.goto = async (url, options) => (same(page.url(), url) ? null : goto(url, options));
  return page;
}
