import * as tools from "@bgord/tools";
import { RedactorKeys } from "./redactor-keys.vo";
import type { RedactorStrategy } from "./redactor.strategy";

export class RedactorUrlQuery implements RedactorStrategy {
  private readonly keys: RedactorKeys;

  constructor(keys?: ReadonlyArray<string>) {
    this.keys = new RedactorKeys(keys);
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
        this.keys.has(key) ? "***" : this.mask(value),
      ]),
    );

    return `${url.slice(0, separator)}?${masked.toString()}`;
  }
}
