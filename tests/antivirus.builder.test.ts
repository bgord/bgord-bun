import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { AntivirusNoopAdapter } from "../src/antivirus-noop.adapter";
import { AntivirusBuilder } from "../src/antivirus.builder";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import { Semaphore } from "../src/semaphore.service";
import * as mocks from "./mocks";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);

const limit = tools.Int.positive(1);
const semaphore = new Semaphore({ limit });

const inner = new AntivirusNoopAdapter();

describe("AntivirusBuilder", () => {
  test("build - bare", async () => {
    using innerSend = spyOn(inner, "scan");
    const antivirus = AntivirusBuilder.of(inner).build();

    await antivirus.scan(mocks.cleanFile);

    expect(innerSend).toHaveBeenCalledTimes(1);
  });

  test("build - with logger", async () => {
    const Logger = new LoggerCollectingAdapter();
    const antivirus = AntivirusBuilder.of(inner).withLogger({ Logger, Clock }).build();

    await CorrelationStorage.run(mocks.correlationId, async () => antivirus.scan(mocks.cleanFile));

    expect(Logger.entries.length).toEqual(2);
  });

  test("build - with semaphore", async () => {
    using semaphoreRun = spyOn(semaphore, "run");
    const antivirus = AntivirusBuilder.of(inner).withSemaphore({ semaphore }).build();

    await antivirus.scan(mocks.cleanFile);

    expect(semaphoreRun).toHaveBeenCalledTimes(1);
  });

  test("build - all", async () => {
    const inner = new AntivirusNoopAdapter();
    const antivirus = AntivirusBuilder.of(inner)
      .withSemaphore({ semaphore })
      .withLogger({ Logger: new LoggerCollectingAdapter(), Clock })
      .build();

    expect(
      await CorrelationStorage.run(mocks.correlationId, async () => antivirus.scan(mocks.cleanFile)),
    ).toEqual({ clean: true });
  });
});
