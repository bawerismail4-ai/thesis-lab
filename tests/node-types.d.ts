// The tests run in Node, but the app itself never does, so the project does
// not carry the whole Node type package. Only the one function the zip test
// needs to unpack what we wrote is declared here.
declare module 'node:zlib' {
  export function inflateRawSync(data: Uint8Array): Uint8Array;
}
