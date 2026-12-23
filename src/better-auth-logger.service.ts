import type { LoggerPort } from "./logger.port";

type LogLevel = "info" | "success" | "warn" | "error" | "debug";

type Dependencies = { Logger: LoggerPort };

export class BetterAuthLogger {
  constructor(private readonly deps: Dependencies) {}

  attach() {
    return {
      disabled: false,
      level: "debug",
      log: (level: LogLevel | undefined, message: string, ...params: ReadonlyArray<unknown>) => {
        const entry = { component: "infra", operation: "better-auth", message, metadata: { params } };
        const error = params.find((param) => param instanceof Error);

        switch (level) {
          case "error":
            return this.deps.Logger.error({ ...entry, error: error ?? new Error(message) });

          case "warn":
            return this.deps.Logger.warn({ ...entry, error });

          case "debug":
            return this.deps.Logger.debug(entry);

          default:
            return this.deps.Logger.info(entry);
        }
      },
    } as const;
  }
}
