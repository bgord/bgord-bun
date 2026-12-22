import type * as tools from "@bgord/tools";
import type { JobRequeuerPort } from "./job-requeuer.port";
import type { GenericJob } from "./job.types";

type RequeueEntry = { id: GenericJob["id"]; revision: GenericJob["revision"]; delay: tools.Duration };

export class JobRequeuerCollectingAdapter implements JobRequeuerPort {
  readonly requeued: Array<RequeueEntry> = [];

  async requeue(
    id: GenericJob["id"],
    revision: GenericJob["revision"],
    delay: tools.Duration,
  ): Promise<void> {
    this.requeued.push({ id, revision, delay });
  }
}
