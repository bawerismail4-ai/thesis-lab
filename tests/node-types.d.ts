// The tests run in Node, but the app itself never does, so the project does
// not carry the whole Node type package. Only the few functions the tests
// themselves need are declared here.
declare module 'node:zlib' {
  export function inflateRawSync(data: Uint8Array): Uint8Array;
}

declare module 'node:fs' {
  export function existsSync(path: string | URL): boolean;
  export function readFileSync(path: string | URL, encoding: 'utf8'): string;
  /* Without an encoding the bytes come back as they are, which is how a
     test reads the size out of a picture's header without decoding it. */
  export function readFileSync(path: string | URL): Uint8Array;
  export function readdirSync(
    path: string,
    options: { withFileTypes: true },
  ): { name: string; isDirectory(): boolean; isFile(): boolean }[];
}
