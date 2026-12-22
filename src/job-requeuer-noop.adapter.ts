import type * as tools from "@bgord/tools";
import type { JobRequeuerPort } from "./job-requeuer.port";
import type { GenericJob } from "./job.types";

export class JobRequeuerNoopAdapter implements JobRequeuerPort {
  async requeue(
    _id: GenericJob["id"],
    _revision: GenericJob["revision"],
    _delay: tools.Duration,
  ): Promise<void> {}
}
