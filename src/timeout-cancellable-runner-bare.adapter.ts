import type * as tools from "@bgord/tools";
import {
  TimeoutCancellableError,
  type TimeoutCancellableRunnerPort,
} from "./timeout-cancellable-runner.port";

export class TimeoutCancellableRunnerBare implements TimeoutCancellableRunnerPort {
  async cancellable<T>(action: (signal: AbortSignal) => Promise<T>, timeout: tools.Duration): Promise<T> {
    const controller = new AbortController();
    const expiration = Promise.withResolvers<never>();
    const reason = new Error(TimeoutCancellableError.Exceeded);

    const canceller = setTimeout(() => {
      expiration.reject(reason);
      controller.abort(reason);
    }, timeout.ms);

    try {
      return await Promise.race([action(controller.signal), expiration.promise]);
    } finally {
      clearTimeout(canceller);
    }
  }
}
