import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { AntivirusNoopAdapter } from "../src/antivirus-noop.adapter";
import { AntivirusWithLoggerAdapter } from "../src/antivirus-with-logger.adapter";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import * as mocks from "./mocks";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);

const base = { component: "infra", operation: "antivirus", correlationId: mocks.correlationId };

describe("AntivirusWithLoggerAdapter", () => {
  test("scan - success", async () => {
    const Logger = new LoggerCollectingAdapter();
    const inner = new AntivirusNoopAdapter();
    const adapter = new AntivirusWithLoggerAdapter({ inner, Logger, Clock });

    expect(
      await CorrelationStorage.run(mocks.correlationId, async () => adapter.scan(mocks.cleanFile)),
    ).toEqual({ clean: true });
    expect(Logger.entries).toEqual([
      {
        message: "Antivirus scan attempt",
        metadata: { size: 3 },
        ...base,
      },
      {
        message: "Antivirus scan success",
        metadata: { clean: true, duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });

  test("scan - detected", async () => {
    const Logger = new LoggerCollectingAdapter();
    const inner = new AntivirusNoopAdapter();
    using _ = spyOn(inner, "scan").mockResolvedValue({ clean: false, signature: "Test-Signature" });
    const adapter = new AntivirusWithLoggerAdapter({ inner, Logger, Clock });

    expect(
      await CorrelationStorage.run(mocks.correlationId, async () => adapter.scan(mocks.cleanFile)),
    ).toEqual({ clean: false, signature: "Test-Signature" });
    expect(Logger.entries).toEqual([
      {
        message: "Antivirus scan attempt",
        metadata: { size: 3 },
        ...base,
      },
      {
        message: "Antivirus scan success",
        metadata: { clean: false, signature: "Test-Signature", duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });

  test("scan - failure", async () => {
    const Logger = new LoggerCollectingAdapter();
    const inner = new AntivirusNoopAdapter();
    using _ = spyOn(inner, "scan").mockImplementation(mocks.throwIntentionalErrorAsync);
    const adapter = new AntivirusWithLoggerAdapter({ inner, Logger, Clock });

    await expect(async () =>
      CorrelationStorage.run(mocks.correlationId, async () => adapter.scan(mocks.cleanFile)),
    ).toThrow(mocks.IntentionalError);
    expect(Logger.entries).toEqual([
      {
        message: "Antivirus scan attempt",
        metadata: { size: 3 },
        ...base,
      },
      {
        message: "Antivirus scan error",
        error: new Error(mocks.IntentionalError),
        metadata: { size: 3, duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });
});
