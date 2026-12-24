/**
 * The Library's front screen: everything the written side of the thesis is
 * made of, in one place, as a list you can read.
 */

import { libraryTabs } from '../core/library';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

export function LibraryPage() {
  const v = useVault();
  const tabs = libraryTabs(v);
  // The singleton vault never changes identity, so the version has to be in
  // the dependency list of anything derived from it. Here the tabs are read
  // on every render, which is cheap and always right.
  void v.getVersion();

  return (
    <>
      <h1>Library</h1>
      <p className="muted">
        The references, the materials, the notebook and the writing &mdash; and the screens that
        work on them. Everything here used to be a separate line in the menu.
      </p>
      <div className="grid two">
        {tabs.map((t) => (
          <a key={t.href} className="card hub-card" href={t.href}>
            <div className="item-title">
              <span aria-hidden="true" style={{ marginRight: '0.4rem' }}>
                {t.icon}
              </span>
              {t.label}
            </div>
            {t.about && <div className="small muted">{t.about}</div>}
          </a>
        ))}
      </div>
    </>
  );
}

/**
 * The strip along the top of every Library screen.
 *
 * It is here so that moving between the references and the citations that
 * are built from them is one tap rather than three. Before this they were
 * two unrelated lines in a menu of thirty-one, and nothing on either screen
 * said the other existed.
 */
export function LibraryTabs() {
  const v = useVault();
  const { path } = useRoute();
  void v.getVersion();
  const tabs = libraryTabs(v);
  const onFront = path[0] === 'library';

  return (
    <nav className="subtabs" aria-label="Library">
      {/* Named Overview rather than Library, because the section holding the
          references is itself called Library in notebooks made before this
          existed, and a strip reading "Library | Library" helps nobody. */}
      <a className={onFront ? 'active' : ''} href="#/library">
        Overview
      </a>
      {tabs.map((t) => (
        <a key={t.href} className={t.match(path) ? 'active' : ''} href={t.href}>
          {t.label}
        </a>
      ))}
    </nav>
  );
}
