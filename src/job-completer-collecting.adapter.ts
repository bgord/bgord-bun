import type { JobCompleterPort } from "./job-completer.port";
import type { GenericJob } from "./job.types";

export class JobCompleterCollectingAdapter implements JobCompleterPort {
  readonly completed: Array<GenericJob["id"]> = [];

  async complete(id: GenericJob["id"]): Promise<void> {
    this.completed.push(id);
  }
}
