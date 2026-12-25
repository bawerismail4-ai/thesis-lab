import { DOE_VIEWS, doeTabs, type DoeStage } from '../core/doe-hub';
import { useRemembered } from '../core/remember';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

export function validDoeStage(k: unknown): k is DoeStage {
  return k === 'batches' || k === 'evaluation' || k === 'analysis';
}

/**
 * Which part of the chapter is open. The strip and the page both read it
 * from the address, so the two cannot disagree and the Back button steps
 * through the parts.
 */
export function useDoeStage(): DoeStage {
  const { query } = useRoute();
  const asked = query.get('tab');
  const [stage] = useRemembered<DoeStage>('doe.tab', 'batches', {
    valid: validDoeStage,
    override: validDoeStage(asked) ? asked : null,
  });
  return stage;
}

export function DoeTabs() {
  const v = useVault();
  const { path } = useRoute();
  void v.getVersion();
  const tabs = doeTabs(v);
  const stage = useDoeStage();
  const onPage = path[0] === 'doe';

  return (
    <nav className="subtabs" aria-label="Design of experiments">
      {tabs.map((t) => {
        const isView = DOE_VIEWS.includes(t);
        const active = isView ? onPage && t.href.endsWith(stage) : t.match(path);
        return (
          <a key={t.href} className={active ? 'active' : ''} href={t.href}>
            {t.label}
          </a>
        );
      })}
    </nav>
  );
}
