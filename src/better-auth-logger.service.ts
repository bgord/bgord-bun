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
        const entry = {
          component: "infra",
          operation: "better-auth",
          message,
          metadata: { params },
        } as const;
        const error = params.find((param) => param instanceof Error);

        if (level === "error") {
          this.deps.Logger.error({ ...entry, error: error ?? new Error(message) });
        } else if (level === "warn") {
          this.deps.Logger.warn({ ...entry, error });
        } else if (level === "debug") {
          this.deps.Logger.debug(entry);
        } else {
          this.deps.Logger.info(entry);
        }
      },
    } as const;
  }
}
