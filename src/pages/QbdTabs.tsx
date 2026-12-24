import { QBD_VIEWS, qbdTabs } from '../core/qbd-hub';
import { useRemembered } from '../core/remember';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

/** Which of the three views of the chapter the QbD page is showing. */
export type QbdView = 'dossier' | 'targets' | 'risk';

export function validView(k: unknown): k is QbdView {
  return k === 'dossier' || k === 'targets' || k === 'risk';
}

/**
 * The view currently chosen, read the same way by the page and by the tab
 * strip above it.
 *
 * Both have to agree, and useRemembered keeps per-component state - calling
 * set() in one does not reach the other. So nothing sets it: the tabs are
 * links that change the address, and both the strip and the page read the
 * address. That also means the browser's own Back button steps through the
 * tabs, which a row of buttons would not have done.
 */
export function useQbdView(): QbdView {
  const { query } = useRoute();
  const asked = query.get('tab');
  const [view] = useRemembered<QbdView>('qbd.tab', 'dossier', {
    valid: validView,
    override: validView(asked) ? asked : null,
  });
  return view;
}

export function QbdTabs() {
  const v = useVault();
  const { path } = useRoute();
  void v.getVersion();
  const tabs = qbdTabs(v);
  const view = useQbdView();
  const onPage = path[0] === 'qbd';

  return (
    <nav className="subtabs" aria-label="Quality by Design">
      {tabs.map((t) => {
        // The three views live at the same address and differ by the query,
        // so they are marked active from the chosen view rather than the path.
        const isView = QBD_VIEWS.includes(t);
        const active = isView ? onPage && t.href.endsWith(view) : t.match(path);
        return (
          <a key={t.href} className={active ? 'active' : ''} href={t.href}>
            {t.label}
          </a>
        );
      })}
    </nav>
  );
}
