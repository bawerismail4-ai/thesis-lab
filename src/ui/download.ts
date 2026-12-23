import { saveFile } from './files';

/** Hand a file to the person, however this device prefers to receive one. */
export function download(blob: Blob, name: string): void {
  void saveFile(blob, name, blob.type);
}
