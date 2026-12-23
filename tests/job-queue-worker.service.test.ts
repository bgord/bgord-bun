import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { CronExpressionSchedules } from "../src/cron-expression.vo";
import { JobClaimerNoopAdapter } from "../src/job-claimer-noop.adapter";
import { JobCompleterCollectingAdapter } from "../src/job-completer-collecting.adapter";
import { JobCompleterNoopAdapter } from "../src/job-completer-noop.adapter";
import { JobEnqueuerNoopAdapter } from "../src/job-enqueuer-noop.adapter";
import { JobFailerCollectingAdapter } from "../src/job-failer-collecting.adapter";
import { JobFailerNoopAdapter } from "../src/job-failer-noop.adapter";
import { JobQueueWithLoggerAdapter } from "../src/job-queue-with-logger.adapter";
import { JobQueueWorker } from "../src/job-queue-worker.service";
import { JobQueueAdapter } from "../src/job-queue.adapter";
import { JobRegistryAdapter } from "../src/job-registry.adapter";
import { JobRequeuerCollectingAdapter } from "../src/job-requeuer-collecting.adapter";
import { JobRequeuerNoopAdapter } from "../src/job-requeuer-noop.adapter";
import { JobRetryPolicyBackoffStrategy } from "../src/job-retry-policy-backoff.strategy";
import { JobRetryPolicyCompositeStrategy } from "../src/job-retry-policy-composite.strategy";
import { JobRetryPolicyLimitStrategy } from "../src/job-retry-policy-limit.strategy";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import { SEND_EMAIL_JOB, SendEmailJobSchema, type SendEmailJobType } from "../src/modules/system/jobs";
import { PayloadSerializerJsonAdapter } from "../src/payload-serializer-json.adapter";
import { RetryBackoffLinearStrategy } from "../src/retry-backoff-linear.strategy";
import * as mocks from "./mocks";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);

const base = tools.Duration.Seconds(1);
const retry = new JobRetryPolicyLimitStrategy(tools.Int.nonNegative(0));

const registry = new JobRegistryAdapter<SendEmailJobType>({
  [SEND_EMAIL_JOB]: { schema: SendEmailJobSchema, retry, handler: async () => {} },
});

const serializer = new PayloadSerializerJsonAdapter();
const enqueuer = new JobEnqueuerNoopAdapter();
const claimer = new JobClaimerNoopAdapter();
const completer = new JobCompleterNoopAdapter();
const failer = new JobFailerNoopAdapter();
const requeuer = new JobRequeuerNoopAdapter();

const deps = { registry, enqueuer, claimer, completer, failer, requeuer, serializer };
const JobQueue = new JobQueueAdapter<SendEmailJobType>(deps);

const limit = tools.Int.positive(10);
const config = { label: "SendEmailWorker", cron: CronExpressionSchedules.EVERY_MINUTE, limit };

const worker = JobQueueWorker(config, { JobQueue });

describe("JobQueueWorker", () => {
  test("config", () => {
    expect(worker.label).toEqual(config.label);
    expect(worker.cron).toEqual(config.cron);
  });

  test("no jobs", async () => {
    const completer = new JobCompleterCollectingAdapter();
    const failer = new JobFailerCollectingAdapter();
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, completer, failer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(completer.completed).toEqual([]);
    expect(failer.failed).toEqual([]);
  });

  test("complete", async () => {
    const completer = new JobCompleterCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([mocks.GenericSendEmailJobSerialized]);
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, claimer, completer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(completer.completed).toEqual([mocks.GenericSendEmailJob.id]);
  });

  test("fail - no retry", async () => {
    const failer = new JobFailerCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([mocks.GenericSendEmailJobSerialized]);
    const registry = new JobRegistryAdapter<SendEmailJobType>({
      [SEND_EMAIL_JOB]: {
        schema: SendEmailJobSchema,
        retry: new JobRetryPolicyLimitStrategy(tools.Int.nonNegative(0)),
        handler: mocks.throwIntentionalErrorAsync,
      },
    });
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, claimer, registry, failer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(failer.failed).toEqual([mocks.GenericSendEmailJob.id]);
  });

  test("fail - requeue", async () => {
    const retry = new JobRetryPolicyCompositeStrategy([
      new JobRetryPolicyLimitStrategy(tools.Int.nonNegative(3)),
      new JobRetryPolicyBackoffStrategy(new RetryBackoffLinearStrategy(base)),
    ]);
    const registry = new JobRegistryAdapter<SendEmailJobType>({
      [SEND_EMAIL_JOB]: { schema: SendEmailJobSchema, retry, handler: mocks.throwIntentionalErrorAsync },
    });
    const requeuer = new JobRequeuerCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([mocks.GenericSendEmailJobSerialized]);
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, claimer, registry, requeuer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(requeuer.requeued).toEqual([
      { id: mocks.GenericSendEmailJob.id, revision: v.parse(tools.RevisionValue, 1), delay: base },
    ]);
  });

  test("fail - out of retries", async () => {
    const failer = new JobFailerCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([
      { ...mocks.GenericSendEmailJobSerialized, revision: v.parse(tools.RevisionValue, 3) },
    ]);
    const registry = new JobRegistryAdapter<SendEmailJobType>({
      [SEND_EMAIL_JOB]: { schema: SendEmailJobSchema, retry, handler: mocks.throwIntentionalErrorAsync },
    });
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, registry, claimer, failer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(failer.failed).toEqual([mocks.GenericSendEmailJob.id]);
  });

  test("complete error - no retry", async () => {
    const completer = new JobCompleterNoopAdapter();
    using _ = spyOn(completer, "complete").mockImplementation(mocks.throwIntentionalErrorAsync);
    const failer = new JobFailerCollectingAdapter();
    const requeuer = new JobRequeuerCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([mocks.GenericSendEmailJobSerialized]);
    const registry = new JobRegistryAdapter<SendEmailJobType>({
      [SEND_EMAIL_JOB]: {
        schema: SendEmailJobSchema,
        retry: new JobRetryPolicyBackoffStrategy(new RetryBackoffLinearStrategy(base)),
        handler: async () => {},
      },
    });
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({
      ...deps,
      claimer,
      registry,
      completer,
      failer,
      requeuer,
    });
    const worker = JobQueueWorker(config, { JobQueue });

    await expect(async () => CorrelationStorage.run(mocks.correlationId, worker.handler)).toThrow(
      mocks.IntentionalError,
    );

    expect(requeuer.requeued).toEqual([]);
    expect(failer.failed).toEqual([]);
  });

  test("multiple jobs", async () => {
    const completer = new JobCompleterCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([
      { ...mocks.GenericSendEmailJobSerialized, id: mocks.userId },
      { ...mocks.GenericSendEmailJobSerialized, id: mocks.anotherUserId },
    ]);
    const JobQueue = new JobQueueAdapter<SendEmailJobType>({ ...deps, claimer, completer });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(completer.completed).toEqual([mocks.userId, mocks.anotherUserId]);
  });

  test("with logger", async () => {
    const completer = new JobCompleterCollectingAdapter();
    const claimer = new JobClaimerNoopAdapter([mocks.GenericSendEmailJobSerialized]);
    const inner = new JobQueueAdapter<SendEmailJobType>({ ...deps, claimer, completer });
    const Logger = new LoggerCollectingAdapter();
    const JobQueue = new JobQueueWithLoggerAdapter({ inner, Logger, Clock });
    const worker = JobQueueWorker(config, { JobQueue });

    await CorrelationStorage.run(mocks.correlationId, worker.handler);

    expect(completer.completed).toEqual([mocks.GenericSendEmailJob.id]);
    expect(Logger.entries).toEqual([
      {
        message: "Job queue claim attempt",
        component: "infra",
        operation: "job_queue",
        metadata: { limit },
        correlationId: mocks.GenericSendEmailJob.correlationId,
      },
      {
        message: "Job queue claim success",
        component: "infra",
        operation: "job_queue",
        metadata: {
          count: 1,
          jobs: [mocks.GenericSendEmailJob],
          limit,
          duration: expect.any(tools.Duration),
        },
        correlationId: mocks.GenericSendEmailJob.correlationId,
      },
      {
        message: "Job queue complete attempt",
        component: "infra",
        operation: "job_queue",
        metadata: { id: mocks.GenericSendEmailJob.id },
        correlationId: mocks.GenericSendEmailJob.correlationId,
      },
      {
        message: "Job queue complete success",
        component: "infra",
        operation: "job_queue",
        metadata: { id: mocks.GenericSendEmailJob.id, duration: expect.any(tools.Duration) },
        correlationId: mocks.GenericSendEmailJob.correlationId,
      },
    ]);
  });
});
