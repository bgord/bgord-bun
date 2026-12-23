import type { ClockPort } from "./clock.port";
import type { LoggerPort } from "./logger.port";
import {
  PrerequisiteVerificationOutcome,
  type PrerequisiteVerificationResult,
  type PrerequisiteVerifierPort,
} from "./prerequisite-verifier.port";
import { Stopwatch } from "./stopwatch.service";

type Dependencies = { Logger: LoggerPort; Clock: ClockPort };

type Config = { inner: PrerequisiteVerifierPort };

export class PrerequisiteVerifierWithLoggerAdapter implements PrerequisiteVerifierPort {
  private readonly base = { component: "infra", operation: "prerequisite_verify" };

  constructor(
    private readonly config: Config,
    private readonly deps: Dependencies,
  ) {}

  async verify(): Promise<PrerequisiteVerificationResult> {
    const stopwatch = new Stopwatch(this.deps);
    const result = await this.config.inner.verify();
    const metadata = { duration: stopwatch.stop() };

    switch (result.outcome) {
      case PrerequisiteVerificationOutcome.success:
        this.deps.Logger.info({ message: `Success - ${this.kind}`, metadata, ...this.base });
        break;

      case PrerequisiteVerificationOutcome.failure:
        this.deps.Logger.error({
          message: `Failure - ${this.kind}`,
          error: result.error,
          metadata,
          ...this.base,
        });
        break;

      case PrerequisiteVerificationOutcome.undetermined:
        this.deps.Logger.info({ message: `Undetermined - ${this.kind}`, metadata, ...this.base });
        break;
    }

    return result;
  }

  get kind(): string {
    return this.config.inner.kind;
  }
}
