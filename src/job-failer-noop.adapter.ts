import type { JobFailerPort } from "./job-failer.port";
import type { GenericJob } from "./job.types";

export class JobFailerNoopAdapter implements JobFailerPort {
  async fail(_id: GenericJob["id"]): Promise<void> {}
}
