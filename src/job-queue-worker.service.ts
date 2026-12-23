import * as tools from "@bgord/tools";
import * as v from "valibot";
import { CorrelationStorage } from "./correlation-storage.service";
import type { CronTask } from "./cron-task.vo";
import type { JobQueuePort } from "./job-queue.port";
import type { GenericJob } from "./job.types";

type Config = { label: CronTask["label"]; cron: CronTask["cron"]; limit: tools.IntegerPositiveType };

type Dependencies<Job extends GenericJob> = { JobQueue: JobQueuePort<Job> };

export function JobQueueWorker<Job extends GenericJob>(config: Config, deps: Dependencies<Job>): CronTask {
  return {
    label: config.label,
    cron: config.cron,
    handler: async () => {
      const jobs = await deps.JobQueue.claim(config.limit);

      for (const job of jobs) {
        await CorrelationStorage.run(job.correlationId, async () => {
          try {
            const handler = deps.JobQueue.getHandler(job.name);

            await handler(job);
          } catch (error) {
            const policy = deps.JobQueue.getRetryPolicy(job.name);

            const retry = policy.evaluate(job, tools.ErrorNormalizer.normalize(error));

            if (!retry) return deps.JobQueue.fail(job.id);
            return deps.JobQueue.requeue(job.id, v.parse(tools.RevisionValue, job.revision + 1), retry);
          }

          // Outside the try: the handler already succeeded, so a failure here must not retry the job
          await deps.JobQueue.complete(job.id);
        });
      }
    },
  };
}
