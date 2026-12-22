import type * as tools from "@bgord/tools";
import type { JobClaimerPort } from "./job-claimer.port";
import type { GenericJob, GenericJobSerialized } from "./job.types";

export class JobClaimerNoopAdapter implements JobClaimerPort {
  constructor(private readonly jobs: ReadonlyArray<GenericJobSerialized> = []) {}

  async claim(
    _names: ReadonlyArray<GenericJob["name"]>,
    _limit: tools.IntegerPositiveType,
  ): Promise<ReadonlyArray<GenericJobSerialized>> {
    return this.jobs;
  }
}
