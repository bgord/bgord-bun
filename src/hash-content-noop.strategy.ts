import type { HashContentStrategy } from "./hash-content.strategy";
import { Hash } from "./hash.vo";

export class HashContentNoopStrategy implements HashContentStrategy {
  async hash(_content: string): Promise<Hash> {
    return Hash.fromString("0".repeat(64));
  }
}
