import { DOE_GROUPS, DOE_STAGES, activeStage, type DoeStage } from '../core/doe-hub';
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
  const stage = useDoeStage();
  // On a section page the strip still lights up the part that section
  // belongs to, so you can see where you are without the section itself
  // having to be a tab.
  const here = activeStage(v, path, stage);

  return (
    <nav className="subtabs" aria-label="Design of experiments">
      {DOE_STAGES.map((k) => (
        <a key={k} className={here === k ? 'active' : ''} href={`#/doe?tab=${k}`}>
          {DOE_GROUPS[k]}
        </a>
      ))}
    </nav>
  );
}
