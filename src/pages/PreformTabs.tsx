import { PREFORM_VIEWS, preformTabs } from '../core/preform-hub';
import { useRemembered } from '../core/remember';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

export type PreformView = 'plan' | 'gellan' | 'drug';

export function validPreformView(k: unknown): k is PreformView {
  return k === 'plan' || k === 'gellan' || k === 'drug';
}

/**
 * The view currently chosen, read the same way by the page and by the strip
 * above it. Nothing sets it: the tabs are links, and both read the address,
 * so the two can never disagree.
 */
export function usePreformView(): PreformView {
  const { query } = useRoute();
  const asked = query.get('tab');
  const [view] = useRemembered<PreformView>('preform.tab', 'plan', {
    valid: validPreformView,
    override: validPreformView(asked) ? asked : null,
  });
  return view;
}

export function PreformTabs() {
  const v = useVault();
  const { path } = useRoute();
  void v.getVersion();
  const tabs = preformTabs(v);
  const view = usePreformView();
  const onPage = path[0] === 'preformulation';

  return (
    <nav className="subtabs" aria-label="Preformulation">
      {tabs.map((t) => {
        const isView = PREFORM_VIEWS.includes(t);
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
