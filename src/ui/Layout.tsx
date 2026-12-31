import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { startUpdateChecks, browserDeps } from '../core/swUpdate';
import { back, useCanGoBack, useRoute } from './router';
import { usePrefs, useVault, vault } from './store';
import { isOutsideRoute } from '../core/home';
import { useUnsavedWork, useWorkWorthKeeping } from './editing';
import { TimerBar } from './timers';
import { BenchBanner, BenchToggle } from './bench';
import { BackupBar } from './BackupBar';
import { SelfCheckBar } from './SelfCheckBar';
import { RecoveryBar } from './RecoveryBar';
import { UpdatedBar } from './UpdatedBar';
import { revealIn } from './reveal';
import { heroFor } from '../core/hero';
import { lightFor, lightStyle } from '../core/chapterLight';
import { WingHero, PageHead } from './WingHero';
import { PanicButton, PrivacyCover } from './PrivacyCover';
import { MusicButton } from './MusicButton';
import { Glyph } from './Glyph';
import { isLibraryRoute } from '../core/library';
import { isQbdRoute } from '../core/qbd-hub';
import { isPreformRoute } from '../core/preform-hub';
import { isDoeRoute } from '../core/doe-hub';
import { isUvRoute } from '../core/uv-hub';
import { LibraryTabs } from '../pages/Library';
import { QbdTabs } from '../pages/QbdTabs';
import { DoeTabs } from '../pages/DoeTabs';
import { PreformTabs } from '../pages/PreformTabs';
import { UvTabs } from '../pages/UvTabs';


export function Layout({ children, onJump }: { children: ReactNode; onJump?: () => void }) {
  // Cards lift into place as you reach them. Re-run on every change of
  // screen, because each screen brings its own cards.
  const main = useRef<HTMLElement>(null);
  const v = useVault();
  const route = useRoute();
  // Whether the menu is on its way out because a link was tapped, rather than
  const { prefs } = usePrefs();
  const outside = isOutsideRoute(route.path, prefs.home);
  const cur = '#/' + route.path.join('/');
  const canBack = useCanGoBack();
  const unsaved = useWorkWorthKeeping();
  // Shown everywhere except the dashboard: either there is history to step
  // back through, or there is a level to go up to. Both are "back" to the
  // student, and having the button appear and disappear would be worse than
  // either.
  const showBack = cur !== '#/';
  const goBack = () => {
    if (
      unsaved &&
      !window.confirm('You are part-way through an entry. Leaving now loses what you have typed. Leave anyway?')
    ) {
      return;
    }
    back(route.path);
  };




  const pageTitle = (() => {
    const [a, b] = route.path;
    // An empty path is the home screen, and which screen that is depends on
    // the preference, so the title has to ask rather than assume.
    if (outside) return 'Outside: the molecule';
    if (!a || a === 'dashboard') return 'Dashboard';
    if (a === 's') return v.schema(b)?.name ?? 'Section';
    return (
      {
        search: 'Search',
        backup: 'Backup',
        export: 'Export PDF',
        settings: 'Settings',
        history: 'Changes & undo',
        sections: 'Sections & fields',
        calculators: 'Calculators',
        analysis: 'Analysis',
        modelling: 'In-silico modelling',
        citations: 'Citations',
        'import-references': 'Import references',
        procedures: 'Ready-made procedures',
        qbd: 'Quality by Design',
        doe: 'DoE',
        supervisor: 'Supervisor',
        figures: 'Figures and tables',
        charts: 'Draw figures',
        appearance: 'Appearance',
        music: 'Music',
        flow: 'Batch flow',
    batch: 'Batch cards',
    preview: 'New look',
    week: 'This week',
        readiness: 'Chapter readiness',
        outside: 'Outside: the molecule',
  gaps: 'The gaps wall',
        submission: 'Submissions desk',
        hall: 'The entrance hall',
        supervision: 'Supervision forms',
        characterisation: 'Characterisation',
        thesis: 'Thesis builder (Word)',
        compare: 'Compare photos',
        library: 'Library',
      uv: 'UV and calibration',
        timers: 'Timers',
        today: 'Today',
        wall: 'The results wall',
        write: 'The writing desk',
        'import-records': 'Bring in a record file',
        verification: 'Checked against the source',
        crosscheck: 'Checked in another program',
        signoff: 'Supervisor sign-off',
      }[a] ?? ''
    );
  })();
  // Only the chapter's own screen gets the banner, never a record inside
  // it: a picture of the room above every single entry is wallpaper.
  const hero = heroFor(route.path[0]);
  // The wing's colour, as two custom properties the stylesheet reads.
  const light = lightStyle(lightFor(route.path[0]));
  useEffect(() => revealIn(main.current), [route.path.join('/'), route.query.toString()]);
  // With the banner showing, the screen's own heading says the same words a
  // second time, two inches lower. Rather than reach into eleven pages and
  // take their headings out - which would leave them headless on any screen
  // with no banner - the duplicate is hidden here, and ONLY when it really
  // is a duplicate: same words, exactly.
  useEffect(() => {
    const el = main.current;
    // Only when a banner is actually showing. Without this guard it hid the
    // heading on every screen whose title matches its own h1 - which is most
    // of them - and left them headless. The smoke suite caught it.
    if (!el || !hero) return;
    const same = Array.from(el.querySelectorAll('h1')).filter(
      (h) => !h.closest('.hero') && h.textContent?.trim() === pageTitle,
    );
    for (const h of same) h.setAttribute('hidden', '');
    return () => {
      for (const h of same) h.removeAttribute('hidden');
    };
  }, [hero, pageTitle, route.path.join('/'), route.query.toString()]);

  return (
    <div className="app with-sidebar">
      {/* THERE IS NO MENU.
          The app is one scroll. Everything it holds - every section, every
          screen - is a block on the home page, in the order the work
          happens, so finding something is scrolling to it rather than
          opening a list of names and reading it. A menu beside that is a
          second way to get everywhere, in a second visual language, and it
          was the last piece of the old app still showing. The home button
          in the bar goes back to the scroll; the back arrow goes back one
          step. Every route still works if it is typed or linked. */}
      <header className="topbar">
        {/* The app's own mark, which used to sit at the head of the menu and
            would have gone with it. It is the way home now: the one fixed
            point in a scrolling app, and it still takes the colour of
            whichever palette is chosen rather than staying blue. */}
        <a className="ghost icon-btn home-btn" aria-label="Home" title="Home" href="#/dashboard">
          <span className="brand-mark" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9.5 3v6.4L5.3 17.6A2 2 0 0 0 7.1 20.6h9.8a2 2 0 0 0 1.8-3L14.5 9.4V3" />
              <path d="M8.3 3h7.4" />
              <path d="M7.6 14.4h8.8" />
            </svg>
          </span>
        </a>
        {showBack && (
          <button
            className="ghost icon-btn back-btn"
            aria-label={canBack ? 'Back' : 'Up a level'}
            title={canBack ? 'Back' : 'Up a level'}
            onClick={goBack}
          >
            <Glyph name="back" />
          </button>
        )}
        <span className="title">{pageTitle}</span>
        {onJump ? (
          // Goes to a screen, a section, a room or an entry by name. The old
          // search is still there, under it, for searching inside what you
          // have written; this is for getting somewhere.
          <button
            className="ghost icon-btn"
            aria-label="Go to anything"
            title="Go to anything (Ctrl+K)"
            onClick={onJump}
          >
            <Glyph name="search" />
          </button>
        ) : (
          <a className="btn ghost icon-btn" href="#/search" aria-label="Search">
            <Glyph name="search" />
          </a>
        )}
        <MusicButton />
        <BenchToggle />
        <button className="ghost icon-btn" aria-label="Lock" title="Lock now" onClick={() => vault.lock()}>
          <Glyph name="lock" />
        </button>
      </header>
      <main ref={main} style={light} className={Object.keys(light).length ? 'lit' : undefined}>
        {/* The room this chapter happens in, across the top. Only on the
            screens that really are a place in the campus. */}
        {/* EVERY SCREEN OPENS THE SAME WAY.
            The app is one scroll, so a screen reached from it cannot arrive
            as a different kind of thing: a plain white page under a title
            bar was the old app showing through, and it is what made this
            read as two or three apps rather than one. So each screen now
            opens on its own full-width head, in the language the scroll
            uses - the room it happens in where there is one, the title in
            the same large type where there is not - and the work follows
            underneath it. */}
        {/* The home scroll opens with its own hero, so it must not be given a
            second head. It is reached both as #/dashboard and as a bare #/
            when the campus is not the chosen landing place - checking only
            the first spelling left the bare one with two titles stacked. */}
        {!route.path[0] || route.path[0] === 'dashboard' ? null : hero ? (
          <WingHero hero={hero} title={pageTitle} />
        ) : (
          <PageHead title={pageTitle} />
        )}
        <div className="page-wrap">
        {isLibraryRoute(v, route.path) && <LibraryTabs />}
        {isQbdRoute(v, route.path) && <QbdTabs />}
        {isUvRoute(v, route.path) && <UvTabs />}
        {isPreformRoute(v, route.path) && <PreformTabs />}
        {isDoeRoute(v, route.path) && <DoeTabs />}
        {(
          <>
            <SelfCheckBar />
            <RecoveryBar />
            <UpdatedBar />
            <BackupBar />
            <BenchBanner />
          </>
        )}
        {children}
        </div>
      </main>
      <TimerBar />
      <PanicButton />
      <PrivacyCover />
    </div>
  );
}

/**
 * Shown when a new version has been downloaded (rendered on every screen).
 *
 * Nothing is installed behind the user's back: the new version waits until
 * they say so. Restarting reloads the page, which means typing the passcode
 * again and losing anything half-written — unsaved work is held in memory
 * only, on purpose, so that nothing unencrypted is ever written to the device.
 * So when something is part-written the bar says so, and asks again before it
 * restarts.
 */
/** Remembers, for this run of the app only, that a restart was already taken. */
const TOOK_UPDATE = 'thesis-lab-took-update';

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    /* Without this the worker is registered once and never asked again, and a
       phone - which resumes the app instead of loading it - never finds out
       that a new version exists. See core/swUpdate.ts. */
    onRegisteredSW(_url, reg) {
      startUpdateChecks(reg ?? null, browserDeps((at) => localStorage.setItem('thesis-lab-last-update-check', String(at))));
    },
  });
  const unsaved = useUnsavedWork();
  const v = useVault();

  // Take the new version by ourselves while the app is locked.
  //
  // Waiting to be asked was the whole design, and for good reason: a notebook
  // must not restart from under you in the middle of an entry and lose what
  // you have typed. But at the lock screen there is nothing to lose - the
  // vault is shut, nothing is part-written - and a reload there is invisible.
  //
  // Without this, a fix can sit on the server while the phone keeps showing
  // the old app, because the banner is easy to miss on a small screen and
  // "Later" hides it for good. The app then looks broken in a way nothing on
  // screen explains: you are told something has changed, and it has not.
  //
  // Once per run of the app, and only once: if the new version somehow still
  // reports that an update is waiting, the banner is shown instead of
  // reloading again, because a reload loop would lock the student out.
  const [tried, setTried] = useState(() => {
    try {
      return sessionStorage.getItem(TOOK_UPDATE) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!needRefresh || v.unlocked || tried) return;
    try {
      sessionStorage.setItem(TOOK_UPDATE, '1');
    } catch {
      // private mode: the guard below still holds for this render tree
    }
    setTried(true);
    void updateServiceWorker(true);
  }, [needRefresh, v.unlocked, tried, updateServiceWorker]);

  if (!needRefresh) return null;
  const restart = () => {
    if (
      unsaved &&
      !window.confirm(
        'You are part-way through an entry. Restarting now loses what you have typed. Save it first, or restart anyway?',
      )
    ) {
      return;
    }
    void updateServiceWorker(true);
  };
  return (
    <div className={`banner update-banner ${unsaved ? 'warn' : 'info'}`} role="status">
      <div>
        <strong>Update available — restart to use it.</strong>
        <div className="small">
          {unsaved
            ? 'You are part-way through an entry. Save it first: a restart loses anything unsaved.'
            : 'Your notebook is not touched. You will type your passcode again.'}
        </div>
        <a className="small" href="#/whats-new">
          What changed?
        </a>
      </div>
      <button className="primary" onClick={restart}>
        Restart now
      </button>
      <button className="ghost" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  );
}
