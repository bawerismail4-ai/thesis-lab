import { useCallback, useEffect, useState } from 'react';
import { Layout, UpdateBanner } from './ui/Layout';
import { JumpBox, useJumpKey } from './ui/JumpBox';
import { Toaster } from './ui/components';
import { useRoute } from './ui/router';
import { PrefsContext, usePrefs, usePrefsState, useVault, vault } from './ui/store';
import { LockScreen } from './pages/LockScreen';
import { Dashboard } from './pages/Dashboard';
import { SectionPage } from './pages/Section';
import { SectionsPage } from './pages/Sections';
import { BackupPage } from './pages/Backup';
import { ExportPage } from './pages/Export';
import { SettingsPage } from './pages/Settings';
import { RecoveryPage } from './pages/Recovery';
import { DeviceCheckPage } from './pages/DeviceCheck';
import { WhatsNewPage } from './pages/WhatsNew';
import { ImportDataPage } from './pages/ImportData';
import { ImportRecordsPage } from './pages/ImportRecords';
import { TimersPage } from './ui/timers';
import { TodayPage } from './pages/Today';
import { Wall } from './pages/Wall';
import { CrossCheckPage } from './pages/CrossCheck';
import { SignOffPage } from './pages/SignOff';
import { VerificationPage } from './pages/Verification';
import { HistoryPage, SearchPage } from './pages/Misc';
import { CalculatorsPage } from './pages/Calculators';
import { AnalysisPage } from './pages/Analysis';
import { ModellingPage } from './pages/Modelling';
import { CitationsPage } from './pages/Citations';
import { LibraryPage } from './pages/Library';
import { UvPage } from './pages/Uv';
import { ImportReferencesPage } from './pages/ImportReferences';
import { ProceduresPage } from './pages/Procedures';
import { ComparePage } from './pages/Compare';
import { ThesisPage } from './pages/Thesis';
import { WritingPage } from './pages/Writing';
import { WritingDesk } from './pages/WritingDesk';
import { FiguresPage } from './pages/Figures';
import { FlowPage } from './pages/Flow';
import { BatchCardPage } from './pages/BatchCard';
import { PreviewPage } from './pages/Preview';
import { WeekPage } from './pages/Week';
import { AppearancePage } from './pages/Appearance';
import { CharacterisationBench } from './pages/Characterisation';
import { DoePage } from './pages/Doe';
import { PreformulationPage } from './pages/Preformulation';
import { QbdPage } from './pages/Qbd';
import { SupervisorPage } from './pages/Supervisor';
import { ChatGate } from './ui/ChatGate';
import { useChatEnabled } from './ui/useAdvanced';
import { chatEnabled } from './ui/advanced';
import { applyPrefs } from './core/prefs';
import { live } from './net/live';
import { moveWordsIntoVault } from './ui/spell';
import { chatSectionId } from './core/detect';
import { runAutoBackup } from './ui/autoBackup';
import { SupervisionPage } from './pages/Supervision';
import { OutsidePage } from './pages/Outside';
import HallPage from './pages/Hall';
import RoomPage from './pages/Room';
import { GapsPage } from './pages/Gaps';
import { SubmissionPage } from './pages/Submission';
import { ReadinessPage } from './pages/Readiness';
import { Backdrop } from './ui/Backdrop';
import { MusicPage } from './pages/Music';
import { player } from './audio/player';
import { isOutsideRoute } from './core/home';


export function App() {
  const prefsState = usePrefsState();
  useEffect(() => {
    applyPrefs(prefsState.prefs);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => applyPrefs(prefsState.prefs);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, [prefsState.prefs]);
  return (
    <PrefsContext.Provider value={prefsState}>
      <Backdrop art={prefsState.prefs.backdrop} strength={prefsState.prefs.backdropStrength} />
      <UpdateBanner />
      <Shell />
      <Toaster />
    </PrefsContext.Provider>
  );
}

function Shell() {
  const v = useVault();
  const route = useRoute();
  const { prefs } = usePrefs();
  useAutoLock();
  // The box that goes anywhere. It lives here rather than on one screen so
  // the same key works from a room, a section or the campus - and it is shut
  // the moment the app locks, since it can see the names of every entry.
  const [jumping, setJumping] = useState(false);
  const openJump = useCallback(() => setJumping(true), []);
  useJumpKey(openJump);
  useEffect(() => {
    if (!v.unlocked) setJumping(false);
  }, [v.unlocked]);
  useEffect(() => {
    // Ask the browser not to clean up our storage (helps on Android/desktop).
    if (v.unlocked) navigator.storage?.persist?.().catch(() => undefined);
  }, [v.unlocked]);
  useEffect(() => {
    // Music stops the moment the app locks, and the player is left with no
    // way to read a file until it is unlocked again. Music carrying on
    // behind a lock screen would announce that the app is open, and what
    // you listen to, to whoever is holding the phone.
    if (!v.unlocked) {
      player.lock();
      return;
    }
    player.connect({ bytes: (id) => v.trackBytes(id), all: () => v.tracks() });
  }, [v, v.unlocked]);
  useEffect(() => {
    // The volume and the shuffle setting are remembered between sessions.
    // What is deliberately NOT remembered is whether music was playing:
    // sound out of a phone that was only just opened is a bad surprise.
    player.setVolume(prefs.musicVolume);
    player.setShuffle(prefs.musicShuffle);
    // Only on the way in. After that the player owns them, or dragging the
    // volume slider would fight with this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    // The automatic backup: a quiet check every ten minutes while unlocked.
    // It writes nothing unless something has changed and enough time has
    // passed, so this costs nothing on a normal day.
    if (!v.unlocked) return;
    let stop = false;
    const tick = () => {
      if (!stop) void runAutoBackup(vault, prefs);
    };
    const t = window.setTimeout(tick, 20_000);
    const i = window.setInterval(tick, 600_000);
    return () => {
      stop = true;
      clearTimeout(t);
      clearInterval(i);
    };
  }, [v.unlocked, prefs]);
  useEffect(() => {
    // The live chat with the supervisor runs while the app is unlocked, so
    // messages arrive on any page. Locking stops it.
    if (!v.unlocked) {
      live.pause();
      return;
    }
    void moveWordsIntoVault(vault);
    // The conversation is not even loaded unless this device has asked for it
    // in Advanced settings, so there is nothing to connect with by default.
    void chatEnabled(vault).then((on) => {
      if (!on || !vault.unlocked) return;
      const chat = chatSectionId(vault);
      if (chat) void live.load(vault, chat);
    });
    // A sleeping phone leaves a connection that looks open but is dead.
    const wake = () => {
      if (!document.hidden && vault.unlocked) void live.wake();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.unlocked]);
  if (!v.unlocked) return <LockScreen />;
  // Drawn over whatever you are standing in, room or page alike.
  const jump = jumping ? <JumpBox onClose={() => setJumping(false)} /> : null;
  // The entrance hall is a room you are standing in, not a page: it fills the
  // screen on its own, with no sidebar over it. Walking through a door is how
  // you leave it, and that is where the menu starts.
  if (route.path[0] === 'hall')
    return (
      <>
        <HallPage />
        {jump}
      </>
    );
  // A room of a wing is the same thing: you are standing in it, so it takes
  // the whole screen. Its address carries which room, and nothing else.
  if (route.path[0] === 'room' && route.path[1])
    return (
      <>
        <RoomPage id={route.path[1]} />
        {jump}
      </>
    );
  return (
    <Layout onJump={openJump}>
      <Page key={route.path.join('/') + '?' + route.query.toString()} />
      {jump}
    </Layout>
  );
}

function Page() {
  const { path } = useRoute();
  const { prefs } = usePrefs();
  // The campus is the front door, so "#/" is the campus unless the student
  // has chosen otherwise. It is checked before the switch because an empty
  // path is not a case label, it is a preference.
  if (isOutsideRoute(path, prefs.home)) return <OutsidePage />;
  switch (path[0]) {
    case undefined:
    case 'dashboard':
      return <Dashboard />;
    case 's':
      return <SectionPage />;
    case 'sections':
      return <SectionsPage />;
    case 'search':
      return <SearchPage />;
    case 'backup':
      return <BackupPage />;
    case 'export':
      return <ExportPage />;
    case 'calculators':
      return <CalculatorsPage />;
    case 'analysis':
      return <AnalysisPage />;
    case 'modelling':
      return <ModellingPage />;
    case 'library':
      return <LibraryPage />;
    case 'uv':
      return <UvPage />;
    case 'citations':
      return <CitationsPage />;
    case 'import-references':
      return <ImportReferencesPage />;
    case 'procedures':
      return <ProceduresPage />;
    case 'figures':
      return <WritingPage />;
    case 'charts':
      return <FiguresPage />;
    case 'appearance':
      return <AppearancePage />;
    case 'music':
      return <MusicPage />;
    case 'flow':
      return <FlowPage />;
    case 'batch':
      return <BatchCardPage />;
    case 'week':
      return <WeekPage />;
    case 'preview':
      return <PreviewPage />;
    case 'supervision':
      return <SupervisionPage />;
    case 'readiness':
      return <ReadinessPage />;
    case 'outside':
      return <OutsidePage />;
    case 'gaps':
      return <GapsPage />;
    case 'submission':
      return <SubmissionPage />;
    case 'characterisation':
      return <CharacterisationBench />;
    case 'thesis':
      return <ThesisPage />;
    case 'compare':
      return <ComparePage />;
    case 'qbd':
      return <QbdPage />;
    case 'preformulation':
      return <PreformulationPage />;
    case 'doe':
      return <DoePage />;
    case 'supervisor':
      return <SupervisorOrGate />;
    case 'history':
      return <HistoryPage />;
    case 'import-data':
      return <ImportDataPage />;
    case 'import-records':
      return <ImportRecordsPage />;
    case 'timers':
      return <TimersPage />;
    case 'today':
      return <TodayPage />;
    case 'wall':
      return <Wall />;
    case 'write':
      return <WritingDesk />;
    case 'verification':
      return <VerificationPage />;
    case 'crosscheck':
      return <CrossCheckPage />;
    case 'signoff':
      return <SignOffPage />;
    case 'recovery':
      return <RecoveryPage />;
    case 'whats-new':
      return <WhatsNewPage />;
    case 'device-check':
      return <DeviceCheckPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <Dashboard />;
  }
}

/** Lock after N minutes without touches/keys, or after N minutes in the background. */
function useAutoLock() {
  const { prefs } = usePrefs();
  useEffect(() => {
    // Bench mode can hold the lock off while the screen is kept awake: you
    // cannot type a passcode with wet gloves on. It is off unless asked for,
    // and it never changes what is stored — only when the app locks itself.
    // “Lock when it leaves the screen” still applies even then: putting the
    // phone away is a deliberate act.
    const holdOff = prefs.bench && prefs.benchNoLock;
    if (holdOff && !prefs.lockWhenHidden) return;
    const limit = prefs.autoLockMinutes * 60_000;
    let last = Date.now();
    let hiddenAt: number | null = null;
    const touch = () => {
      last = Date.now();
    };
    const check = () => {
      if (holdOff) return;
      if (vault.unlocked && Date.now() - last > limit) vault.lock();
    };
    const vis = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        // Strictest setting: lock the moment the app leaves the screen.
        if (prefs.lockWhenHidden && vault.unlocked) vault.lock();
      } else {
        if (!holdOff && hiddenAt && Date.now() - hiddenAt > limit) vault.lock();
        hiddenAt = null;
        touch();
      }
    };
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', vis);
    const t = setInterval(check, 10_000);
    return () => {
      evs.forEach((e) => window.removeEventListener(e, touch, { capture: true }));
      document.removeEventListener('visibilitychange', vis);
      clearInterval(t);
    };
  }, [prefs.autoLockMinutes, prefs.bench, prefs.benchNoLock, prefs.lockWhenHidden]);
}

/** The conversation, or the explanation of why it is not here. */
function SupervisorOrGate() {
  const on = useChatEnabled();
  if (on === null) return null;
  return on ? <SupervisorPage /> : <ChatGate />;
}
