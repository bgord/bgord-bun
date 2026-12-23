import type * as tools from "@bgord/tools";
import { TimeoutError, type TimeoutRunnerPort } from "./timeout-runner.port";

export class TimeoutRunnerBareAdapter implements TimeoutRunnerPort {
  async run<T>(action: Promise<T>, timeout: tools.Duration): Promise<T> {
    const expiration = Promise.withResolvers<never>();
    const reason = new Error(TimeoutError.Exceeded);

    const canceller = setTimeout(() => expiration.reject(reason), timeout.ms);

    try {
      return await Promise.race([action, expiration.promise]);
    } finally {
      clearTimeout(canceller);
    }
  }
}
