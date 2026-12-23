import type { HashContentStrategy } from "./hash-content.strategy";
import { Hash } from "./hash.vo";

export class HashContentSha256Strategy implements HashContentStrategy {
  async hash(content: string): Promise<Hash> {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));

    return Hash.fromBuffer(new Uint8Array(digest));
  }
}
