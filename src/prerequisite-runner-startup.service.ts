import type { ClockPort } from "./clock.port";
import type { LoggerPort } from "./logger.port";
import { PrerequisiteVerificationOutcome } from "./prerequisite-verifier.port";
import type { Prerequisite } from "./prerequisite.vo";

export const PrerequisitesError = { Failure: "prerequisites.failure" };

type Dependencies = { Logger: LoggerPort; Clock: ClockPort };

export class PrerequisiteRunnerStartup {
  private readonly base = { component: "infra", operation: "startup" };

  constructor(private readonly deps: Dependencies) {}

  async check(prerequisites: ReadonlyArray<Prerequisite>) {
    const result = await Promise.all(
      prerequisites
        .filter((prerequisite) => prerequisite.enabled)
        .map(async (prerequisite) => ({
          prerequisite,
          outcome: await prerequisite.build().verify(),
        })),
    );

    const failures = result.flatMap(({ prerequisite, outcome }) =>
      outcome.outcome === PrerequisiteVerificationOutcome.failure
        ? [{ prerequisite, error: outcome.error ?? new Error("Unknown error") }]
        : [],
    );

    if (failures.length === 0) return this.deps.Logger.info({ message: "Prerequisites ok", ...this.base });

    for (const { prerequisite, error } of failures) {
      this.deps.Logger.error({
        message: "Prerequisite failed",
        metadata: { label: prerequisite.label, kind: prerequisite.kind },
        error,
        ...this.base,
      });
    }

    throw new Error(PrerequisitesError.Failure);
  }
}
