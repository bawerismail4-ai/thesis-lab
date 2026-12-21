// Reading the advanced switches from React.
import { useEffect, useState } from 'react';
import { chatEnabled } from './advanced';
import { useVault } from './store';

/** Whether the supervisor conversation is switched on for THIS device. */
export function useChatEnabled(): boolean | null {
  const v = useVault();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void chatEnabled(v).then((x) => live && setOn(x));
    return () => {
      live = false;
    };
  }, [v, v.version]);
  return on;
}
