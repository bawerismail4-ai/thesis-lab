// The campus's contract with the app. campus.js says why it is JavaScript.

/** One of the fixed places to stand, offered as a button. */
export interface CampusView {
  id: string;
  name: string;
}

export interface Campus {
  views: CampusView[];
  /** 'day' | 'dusk' | 'night'. */
  setSky(k: string): void;
  /** Fly to one of `views`, by id. */
  go(id: string): void;
  /** Show or hide the floating names of the wings. */
  setLabels(on: boolean): void;
  /** Stop the loop and give back the WebGL context. Always call this. */
  dispose(): void;
}

export interface CampusOptions {
  /** Called with an atom key ('C4', 'K1', …) when a building is tapped. */
  onPick?: (key: string) => void;
}

export function mountCampus(
  canvas: HTMLCanvasElement,
  labelBox: HTMLElement,
  opts?: CampusOptions,
): Campus;
