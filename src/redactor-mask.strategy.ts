import * as tools from "@bgord/tools";
import { RedactorKeys } from "./redactor-keys.vo";
import type { RedactorStrategy } from "./redactor.strategy";

export class RedactorMask implements RedactorStrategy {
  static readonly DEFAULT_KEYS = RedactorKeys.DEFAULT;

  private readonly keys: RedactorKeys;

  constructor(keys?: ReadonlyArray<string>) {
    this.keys = new RedactorKeys(keys);
  }

  redact<T>(input: T): T {
    return tools.deepCloneWith(input, (_value, key) =>
      typeof key === "string" && this.keys.has(key) ? "***" : undefined,
    );
  }
}
