// What stands where the supervisor conversation would be, until it is asked for.
//
// Not a locked door with no explanation: it says plainly what the feature is,
// what it would change about this app, and what it would not, and then lets
// the person decide.
import { CHAT_WARNING } from './advanced';
import { go } from './router';
import { Icon } from './Icon';

export function ChatGate() {
  return (
    <div>
      <h1>Supervisor</h1>
      <div className="card">
        <h2><Icon glyph={"\u1f4ac"} label="The supervisor conversation is switched off" /> The supervisor conversation is switched off</h2>
        <p>
          This is the only part of Thesis Lab that can send anything off your device, so it stays hidden until you
          turn it on yourself.
        </p>
        <div className="banner warn">
          <div>{CHAT_WARNING}</div>
        </div>
        <p className="small muted">
          If you only need your supervisor to sign off on what you have written, you do not need this at all:{' '}
          <a href="#/signoff">Supervisor sign-off</a> works entirely offline, and so does the encrypted message file
          you can hand over on a USB stick.
        </p>
        <button className="primary" onClick={() => go('/settings?advanced=1')}>
          Open Advanced settings
        </button>
      </div>
    </div>
  );
}
