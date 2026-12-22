import perf_hooks from "node:perf_hooks";
import * as tools from "@bgord/tools";

export type EventLoopLagSnapshotType = { p50: tools.Duration; p95: tools.Duration; p99: tools.Duration };

export const EventLoopLagError = { NotStarted: "event.loop.lag.not.started" };

export class EventLoopLag {
  private static histogram: ReturnType<typeof perf_hooks.monitorEventLoopDelay> | null = null;
  private static resolution = tools.Duration.Ms(20);

  static start(resolution: tools.Duration = tools.Duration.Ms(20)): void {
    if (EventLoopLag.histogram) return;

    EventLoopLag.resolution = resolution;
    EventLoopLag.histogram = perf_hooks.monitorEventLoopDelay({ resolution: resolution.ms });
    EventLoopLag.histogram.enable();
  }

  static snapshot(): EventLoopLagSnapshotType {
    if (!EventLoopLag.histogram) throw new Error(EventLoopLagError.NotStarted);

    const snapshot = {
      p50: EventLoopLag.lag(EventLoopLag.histogram.percentile(50)),
      p95: EventLoopLag.lag(EventLoopLag.histogram.percentile(95)),
      p99: EventLoopLag.lag(EventLoopLag.histogram.percentile(99)),
    };

    EventLoopLag.histogram.reset();

    return snapshot;
  }

  // The histogram measures the whole gap between samples, so an idle loop reads as the resolution
  private static lag(gap: number): tools.Duration {
    return tools.Duration.Ns(Math.max(0, gap - EventLoopLag.resolution.ms * 1_000_000));
  }

  /** @internal */
  static _resetForTest(): void {
    EventLoopLag.histogram = null;
  }
}
