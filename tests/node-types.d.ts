// The tests run in Node, but the app itself never does, so the project does
// not carry the whole Node type package. Only the few functions the tests
// themselves need are declared here.
declare module 'node:zlib' {
  export function inflateRawSync(data: Uint8Array): Uint8Array;
}

declare module 'node:fs' {
  export function existsSync(path: string | URL): boolean;
  export function readFileSync(path: string | URL, encoding: 'utf8'): string;
  export function readdirSync(
    path: string,
    options: { withFileTypes: true },
  ): { name: string; isDirectory(): boolean; isFile(): boolean }[];
}
