import { describe, expect, spyOn, test } from "bun:test";
import perf_hooks from "node:perf_hooks";
import * as tools from "@bgord/tools";
import { EventLoopLag } from "../src/event-loop-lag.service";

const histogram = {
  enable: () => {},
  reset: () => {},
  percentile: (value: number) => {
    if (value === 50) return 19_000_000;
    if (value === 95) return 25_000_000;
    if (value === 99) return 29_000_000;
    return 0;
  },
} as ReturnType<typeof perf_hooks.monitorEventLoopDelay>;

describe("EventLoopLag", () => {
  test("start - idempotency", () => {
    using monitorEventLoopDelay = spyOn(perf_hooks, "monitorEventLoopDelay").mockReturnValue(histogram);
    EventLoopLag._resetForTest();

    EventLoopLag.start();
    EventLoopLag.start();
    EventLoopLag.start();

    expect(monitorEventLoopDelay).toHaveBeenCalledTimes(1);
  });

  test("start - custom resolution", () => {
    using monitorEventLoopDelay = spyOn(perf_hooks, "monitorEventLoopDelay").mockReturnValue(histogram);
    using enable = spyOn(histogram, "enable");
    EventLoopLag._resetForTest();

    EventLoopLag.start(tools.Duration.Ms(40));

    expect(monitorEventLoopDelay).toHaveBeenCalledWith({ resolution: 40 });
    expect(enable).toHaveBeenCalled();
  });

  test("snapshot", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(perf_hooks, "monitorEventLoopDelay").mockReturnValue(histogram));
    const reset = spies.use(spyOn(histogram, "reset"));
    EventLoopLag._resetForTest();
    EventLoopLag.start();

    const snapshot = EventLoopLag.snapshot();

    expect(snapshot.p50.equals(tools.Duration.Ms(0))).toEqual(true);
    expect(snapshot.p95.equals(tools.Duration.Ms(5))).toEqual(true);
    expect(snapshot.p99.equals(tools.Duration.Ms(9))).toEqual(true);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  test("snapshot - custom resolution", () => {
    using _ = spyOn(perf_hooks, "monitorEventLoopDelay").mockReturnValue(histogram);
    EventLoopLag._resetForTest();
    EventLoopLag.start(tools.Duration.Ms(10));

    const snapshot = EventLoopLag.snapshot();

    expect(snapshot.p50.equals(tools.Duration.Ms(9))).toEqual(true);
    expect(snapshot.p95.equals(tools.Duration.Ms(15))).toEqual(true);
    expect(snapshot.p99.equals(tools.Duration.Ms(19))).toEqual(true);
  });

  test("snapshot - not started", () => {
    EventLoopLag._resetForTest();

    expect(() => EventLoopLag.snapshot()).toThrow("event.loop.lag.not.started");
  });
});
