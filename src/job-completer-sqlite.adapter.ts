// [BUN DEPENDENCY]
import type { Database } from "bun:sqlite";
import type { JobCompleterPort } from "./job-completer.port";
import { JobStatusEnum } from "./job-status.vo";
import type { GenericJob } from "./job.types";

type Dependencies = { db: Database };

export class JobCompleterSqliteAdapter implements JobCompleterPort {
  constructor(private readonly deps: Dependencies) {}

  async complete(id: GenericJob["id"]): Promise<void> {
    this.deps.db.run<[GenericJob["id"]]>(
      `UPDATE jobs SET status = '${JobStatusEnum.completed}' WHERE id = $id`,
      [id],
    );
  }
}
