import os from "node:os";
import * as tools from "@bgord/tools";
import type { BuildInfoType } from "./build-info.vo";
import type { ClockPort } from "./clock.port";
import type { CommitShaValueType } from "./commit-sha-value.vo";
import type { JobQueueStatsProviderPort, JobQueueStatsSnapshot } from "./job-queue-stats-provider.port";
import type { LoggerStatsProviderPort, LoggerStatsSnapshot } from "./logger-stats-provider.port";
import type { NodeEnvironmentEnum } from "./node-env.vo";
import { PrerequisiteVerifierSelfAdapter } from "./prerequisite-verifier-self.adapter";
import {
  PrerequisiteVerificationOutcome,
  type PrerequisiteVerificationResult,
} from "./prerequisite-verifier.port";
import { Prerequisite, type PrerequisiteLabelType } from "./prerequisite.vo";
import type { ReactiveConfigPort } from "./reactive-config.port";
import type { RedactorStrategy } from "./redactor.strategy";
import type { RuntimeStatsProviderPort } from "./runtime-stats-provider.port";
import { Stopwatch } from "./stopwatch.service";
import type { UptimeResultType } from "./uptime.service";

export enum HealthcheckStatusEnum {
  healthy = "healthy",
  degraded = "degraded",
  unhealthy = "unhealthy",
}

export type HealthcheckDependencies = {
  Clock: ClockPort;
  BuildInfoConfig: ReactiveConfigPort<BuildInfoType>;
  RuntimeStatsProvider: RuntimeStatsProviderPort;
  LoggerStatsProvider?: LoggerStatsProviderPort;
  JobQueueStatsProvider?: JobQueueStatsProviderPort;
};

export type HealthcheckConfig = {
  Env: NodeEnvironmentEnum;
  prerequisites: ReadonlyArray<Prerequisite>;
  redactor: RedactorStrategy;
};

const self = new Prerequisite("self", new PrerequisiteVerifierSelfAdapter());

export const HealthcheckStatusCode = {
  [HealthcheckStatusEnum.healthy]: 200,
  [HealthcheckStatusEnum.degraded]: 207,
  [HealthcheckStatusEnum.unhealthy]: 424,
} as const;

export type HealthcheckResult = {
  status: HealthcheckStatusEnum;
  code: (typeof HealthcheckStatusCode)[keyof typeof HealthcheckStatusCode];
  deployment: {
    version: string;
    timestamp: tools.TimestampValueType;
    date: string;
    sha: CommitShaValueType;
    sizes: { server: string; web: { js: string; css: string } };
    environment: NodeEnvironmentEnum;
  };
  server: {
    pid: typeof process.pid;
    hostname: ReturnType<typeof os.hostname>;
    cpus: tools.IntegerNonNegativeType;
    startup: tools.TimestampValueType;
    uptime: Omit<UptimeResultType, "duration"> & { ms: tools.DurationMsType };
    memory: {
      total: { bytes: tools.Size["bytes"]; formatted: ReturnType<tools.Size["format"]> };
      heap: {
        used: { bytes: tools.Size["bytes"]; formatted: ReturnType<tools.Size["format"]> };
        total: { bytes: tools.Size["bytes"]; formatted: ReturnType<tools.Size["format"]> };
      };
    };
    cpu: { time: { user: tools.DurationMsType; system: tools.DurationMsType } };
    eventLoop: {
      lag: { p50: tools.DurationMsType; p95: tools.DurationMsType; p99: tools.DurationMsType };
    };
    inFlight: tools.IntegerType;
  };
  details: ReadonlyArray<{
    label: PrerequisiteLabelType;
    outcome: PrerequisiteVerificationResult;
    ms: tools.DurationMsType;
  }>;
  logger?: LoggerStatsSnapshot;
  queue?: JobQueueStatsSnapshot;
  ms: tools.Duration["ms"];
  timestamp: tools.TimestampValueType;
  headers: Record<string, string>;
};

export class HealthcheckHandler {
  constructor(
    private readonly config: HealthcheckConfig,
    private readonly deps: HealthcheckDependencies,
  ) {}

  async check(): Promise<HealthcheckResult> {
    const stopwatch = new Stopwatch(this.deps);

    const prerequisites = [self, ...this.config.prerequisites]
      .filter((prerequisite) => prerequisite.enabled)
      .filter((prerequisite) => prerequisite.kind !== "port");

    const details = await Promise.all(
      prerequisites.map(async (prerequisite) => {
        const stopwatch = new Stopwatch(this.deps);

        const outcome = await prerequisite.build().verify();

        return {
          label: prerequisite.label,
          outcome: this.config.redactor.redact(outcome),
          ms: stopwatch.stop().ms,
        };
      }),
    );

    const hasFailure = details.some(
      (result) => result.outcome.outcome === PrerequisiteVerificationOutcome.failure,
    );
    const hasUndetermined = details.some(
      (result) => result.outcome.outcome === PrerequisiteVerificationOutcome.undetermined,
    );

    // eslint-disable-next-line no-nested-ternary
    const status = hasFailure
      ? HealthcheckStatusEnum.unhealthy
      : hasUndetermined
        ? HealthcheckStatusEnum.degraded
        : HealthcheckStatusEnum.healthy;

    const build = await this.deps.BuildInfoConfig.get();
    const { uptime, memory, cpu, eventLoop, inFlight } = this.deps.RuntimeStatsProvider.getStats();

    return {
      status,
      code: HealthcheckStatusCode[status],
      details,
      deployment: {
        version: build.version,
        timestamp: build.timestamp,
        date: tools.Timestamp.fromNumber(build.timestamp).toInstant().toString(),
        sha: build.sha,
        sizes: {
          server: tools.Size.fromBytes(build.sizes.server).format(tools.Size.unit.MB),
          web: {
            js: tools.Size.fromBytes(build.sizes.web.js).format(tools.Size.unit.kB),
            css: tools.Size.fromBytes(build.sizes.web.css).format(tools.Size.unit.kB),
          },
        },
        environment: this.config.Env,
      },
      server: {
        pid: process.pid,
        hostname: os.hostname(),
        cpus: tools.Int.nonNegative(os.cpus().length),
        startup: this.deps.Clock.now().subtract(uptime.duration).ms,
        uptime: { ms: uptime.duration.ms, formatted: uptime.formatted },
        memory: {
          total: { bytes: memory.total.toBytes(), formatted: memory.total.format(tools.Size.unit.MB) },
          heap: {
            used: {
              bytes: memory.heap.used.toBytes(),
              formatted: memory.heap.used.format(tools.Size.unit.MB),
            },
            total: {
              bytes: memory.heap.total.toBytes(),
              formatted: memory.heap.total.format(tools.Size.unit.MB),
            },
          },
        },
        cpu: { time: { user: cpu.time.user.ms, system: cpu.time.system.ms } },
        eventLoop: {
          lag: { p50: eventLoop.lag.p50.ms, p95: eventLoop.lag.p95.ms, p99: eventLoop.lag.p99.ms },
        },
        inFlight,
      },
      logger: this.deps.LoggerStatsProvider?.getStats(),
      queue: await this.deps.JobQueueStatsProvider?.getStats().catch(() => undefined),
      ms: stopwatch.stop().ms,
      timestamp: this.deps.Clock.now().ms,
      headers: { "Cache-Control": "no-store" },
    };
  }
}
