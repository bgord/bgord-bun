import * as tools from "@bgord/tools";
import { RedactorKey } from "./redactor-key.vo";
import { RedactorMask } from "./redactor-mask.strategy";
import type { RedactorStrategy } from "./redactor.strategy";

export class RedactorUrlQuery implements RedactorStrategy {
  private readonly keys: Set<string>;

  constructor(keys?: ReadonlyArray<string>) {
    this.keys = new Set(
      (keys?.length ? keys : RedactorMask.DEFAULT_KEYS).map((key) => RedactorKey.fromString(key).get()),
    );
  }

  redact<T>(input: T): T {
    return tools.deepCloneWith(input, (value, key) =>
      key === "url" && typeof value === "string" ? this.mask(value) : undefined,
    );
  }

  private mask(url: string): string {
    const separator = url.indexOf("?");
    const query = url.slice(separator + 1);

    if (separator === -1 || !query) return url;

    const masked = new URLSearchParams(
      Array.from(new URLSearchParams(query), ([key, value]) => [
        key,
        this.keys.has(RedactorKey.fromString(key).get()) ? "***" : this.mask(value),
      ]),
    );

    return `${url.slice(0, separator)}?${masked.toString()}`;
  }
}
