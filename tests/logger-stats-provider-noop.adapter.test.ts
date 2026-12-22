import { describe, expect, test } from "bun:test";
import { LoggerStatsProviderNoopAdapter } from "../src/logger-stats-provider-noop.adapter";
import { LoggerState } from "../src/logger-stats-provider.port";

const adapter = new LoggerStatsProviderNoopAdapter();

describe("LoggerStatsProviderNoopAdapter", () => {
  test("getStats", () => {
    expect(adapter.getStats()).toEqual({
      state: LoggerState.open,
      dropped: 0,
      deliveryFailures: 0,
      accepted: 0,
    });
  });
});
