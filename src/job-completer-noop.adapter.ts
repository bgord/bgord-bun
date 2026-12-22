import type { JobCompleterPort } from "./job-completer.port";
import type { GenericJob } from "./job.types";

export class JobCompleterNoopAdapter implements JobCompleterPort {
  async complete(_id: GenericJob["id"]): Promise<void> {}
}
