import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { Hash } from "../src/hash.vo";
import { IdempotencyStoreNoopAdapter } from "../src/idempotency-store-noop.adapter";
import { IdempotencyStoreWithLoggerAdapter } from "../src/idempotency-store-with-logger.adapter";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import * as mocks from "./mocks";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);
const inner = new IdempotencyStoreNoopAdapter();

const subject = Hash.fromString("a".repeat(64));

const base = { component: "infra", operation: "idempotency_store", correlationId: mocks.correlationId };

describe("IdempotencyStoreWithLoggerAdapter", () => {
  test("claim - success", async () => {
    const Logger = new LoggerCollectingAdapter();
    const adapter = new IdempotencyStoreWithLoggerAdapter({ inner, Logger, Clock });

    expect(await CorrelationStorage.run(mocks.correlationId, async () => adapter.claim(subject))).toEqual(
      true,
    );
    expect(Logger.entries).toEqual([
      {
        message: "Idempotency store claim attempt",
        metadata: { subject: "a".repeat(64) },
        ...base,
      },
      {
        message: "Idempotency store claim success",
        metadata: { subject: "a".repeat(64), duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });

  test("claim - duplicate", async () => {
    const Logger = new LoggerCollectingAdapter();
    using _ = spyOn(inner, "claim").mockResolvedValue(false);
    const adapter = new IdempotencyStoreWithLoggerAdapter({ inner, Logger, Clock });

    expect(await CorrelationStorage.run(mocks.correlationId, async () => adapter.claim(subject))).toEqual(
      false,
    );
    expect(Logger.entries).toEqual([
      {
        message: "Idempotency store claim attempt",
        metadata: { subject: "a".repeat(64) },
        ...base,
      },
      {
        message: "Idempotency store claim duplicate",
        metadata: { subject: "a".repeat(64), duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });

  test("claim - failure", async () => {
    const Logger = new LoggerCollectingAdapter();
    using _ = spyOn(inner, "claim").mockImplementation(mocks.throwIntentionalErrorAsync);
    const adapter = new IdempotencyStoreWithLoggerAdapter({ inner, Logger, Clock });

    await expect(async () =>
      CorrelationStorage.run(mocks.correlationId, async () => adapter.claim(subject)),
    ).toThrow(mocks.IntentionalError);
    expect(Logger.entries).toEqual([
      {
        message: "Idempotency store claim attempt",
        metadata: { subject: "a".repeat(64) },
        ...base,
      },
      {
        message: "Idempotency store claim error",
        error: new Error(mocks.IntentionalError),
        metadata: { subject: "a".repeat(64), duration: expect.any(tools.Duration) },
        ...base,
      },
    ]);
  });

  test("release - success", async () => {
    const Logger = new LoggerCollectingAdapter();
    const adapter = new IdempotencyStoreWithLoggerAdapter({ inner, Logger, Clock });

    await CorrelationStorage.run(mocks.correlationId, async () => adapter.release(subject));

    expect(Logger.entries).toEqual([
      {
        message: "Idempotency store release success",
        metadata: { subject: "a".repeat(64) },
        ...base,
      },
    ]);
  });

  test("release - failure", async () => {
    const Logger = new LoggerCollectingAdapter();
    using _ = spyOn(inner, "release").mockImplementation(mocks.throwIntentionalErrorAsync);
    const adapter = new IdempotencyStoreWithLoggerAdapter({ inner, Logger, Clock });

    await expect(async () =>
      CorrelationStorage.run(mocks.correlationId, async () => adapter.release(subject)),
    ).toThrow(mocks.IntentionalError);
    expect(Logger.entries).toEqual([
      {
        message: "Idempotency store release error",
        error: new Error(mocks.IntentionalError),
        metadata: { subject: "a".repeat(64) },
        ...base,
      },
    ]);
  });
});
