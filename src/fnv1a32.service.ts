// FNV-1a 32-bit constants, fixed by the algorithm
const OFFSET_BASIS = 0x811c9dc5;
const PRIME = 0x01000193;

export function fnv1a32(input: string): number {
  let hash = OFFSET_BASIS;

  for (let i = 0; i < input.length; i++) {
    // Math.imul multiplies as 32-bit integers, a plain * would lose precision
    hash = Math.imul(hash ^ input.charCodeAt(i), PRIME);
  }

  // Force into an unsigned 32-bit integer
  return hash >>> 0;
}
