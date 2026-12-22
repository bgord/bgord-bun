import type { HashBytesStrategy } from "./hash-bytes.strategy";
import { Hash } from "./hash.vo";

export class HashBytesNoopStrategy implements HashBytesStrategy {
  async hash(_content: ArrayBuffer): Promise<Hash> {
    return Hash.fromString("0".repeat(64));
  }
}
