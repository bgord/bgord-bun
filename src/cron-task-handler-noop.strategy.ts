import type { CronTaskHandlerStrategy } from "./cron-task-handler.strategy";
import type { CronTask } from "./cron-task.vo";

export class CronTaskHandlerNoopStrategy implements CronTaskHandlerStrategy {
  handle(task: CronTask): CronTask {
    return { ...task, handler: async () => {} };
  }
}
