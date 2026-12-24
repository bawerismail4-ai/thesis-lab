import { UV_VIEWS, uvTabs } from '../core/uv-hub';
import { useRemembered } from '../core/remember';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

export type UvView = 'method' | 'media' | 'plan' | 'curves';

export function validUvView(k: unknown): k is UvView {
  return k === 'method' || k === 'media' || k === 'plan' || k === 'curves';
}

/**
 * The view currently chosen, read the same way by the page and by the strip
 * above it. Nothing sets it: the tabs are links that change the address, and
 * both read the address, so the two can never disagree - and the browser's
 * Back button steps through the tabs, which a row of buttons would not.
 */
export function useUvView(): UvView {
  const { query } = useRoute();
  const asked = query.get('tab');
  const [view] = useRemembered<UvView>('uv.tab', 'method', {
    valid: validUvView,
    override: validUvView(asked) ? asked : null,
  });
  return view;
}

export function UvTabs() {
  const v = useVault();
  const { path } = useRoute();
  void v.getVersion();
  const tabs = uvTabs(v);
  const view = useUvView();
  const onPage = path[0] === 'uv';

  return (
    <nav className="subtabs" aria-label="UV and calibration">
      {tabs.map((t) => {
        const isView = UV_VIEWS.includes(t);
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
