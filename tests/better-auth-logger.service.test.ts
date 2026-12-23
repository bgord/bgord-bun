import { describe, expect, spyOn, test } from "bun:test";
import { BetterAuthLogger } from "../src/better-auth-logger.service";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import * as mocks from "./mocks";

describe("BetterAuthLogger", () => {
  test("attach", () => {
    const Logger = new LoggerCollectingAdapter();

    const service = new BetterAuthLogger({ Logger }).attach();

    expect(service.disabled).toEqual(false);
    expect(service.level).toEqual("debug");
  });

  test("info", () => {
    const Logger = new LoggerCollectingAdapter();
    const service = new BetterAuthLogger({ Logger }).attach();

    using loggerInfo = spyOn(Logger, "info");

    service.log("info", "User login attempt");
    service.log("success", "User logged in");

    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message: "User login attempt",
        metadata: { params: [] },
        operation: "better-auth",
      },
      { component: "infra", message: "User logged in", metadata: { params: [] }, operation: "better-auth" },
    ]);
    expect(loggerInfo).toHaveBeenCalledTimes(2);
  });

  test("debug", () => {
    const Logger = new LoggerCollectingAdapter();
    using loggerDebug = spyOn(Logger, "debug");
    const service = new BetterAuthLogger({ Logger }).attach();

    service.log("debug", "User metadata");

    expect(Logger.entries).toEqual([
      { component: "infra", message: "User metadata", metadata: { params: [] }, operation: "better-auth" },
    ]);
    expect(loggerDebug).toHaveBeenCalled();
  });

  test("warn", () => {
    const Logger = new LoggerCollectingAdapter();
    using loggerWarn = spyOn(Logger, "warn");
    const service = new BetterAuthLogger({ Logger }).attach();

    service.log("warn", "User unavailable");

    expect(Logger.entries).toEqual([
      { component: "infra", message: "User unavailable", metadata: { params: [] }, operation: "better-auth" },
    ]);
    expect(loggerWarn).toHaveBeenCalled();
  });

  test("warn - error param", () => {
    const Logger = new LoggerCollectingAdapter();
    const service = new BetterAuthLogger({ Logger }).attach();

    service.log("warn", "User unavailable", new Error(mocks.IntentionalError));

    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message: "User unavailable",
        metadata: { params: [new Error(mocks.IntentionalError)] },
        operation: "better-auth",
        error: new Error(mocks.IntentionalError),
      },
    ]);
  });

  test("error", () => {
    const message = "User does not exist";
    const Logger = new LoggerCollectingAdapter();
    const service = new BetterAuthLogger({ Logger }).attach();

    service.log("error", message, { error: new Error(mocks.IntentionalError) });

    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message,
        metadata: { params: [{ error: new Error(mocks.IntentionalError) }] },
        operation: "better-auth",
        error: new Error(message),
      },
    ]);
  });

  test("error - error param", () => {
    const Logger = new LoggerCollectingAdapter();
    const service = new BetterAuthLogger({ Logger }).attach();

    service.log("error", "User does not exist", new Error(mocks.IntentionalError));

    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message: "User does not exist",
        metadata: { params: [new Error(mocks.IntentionalError)] },
        operation: "better-auth",
        error: new Error(mocks.IntentionalError),
      },
    ]);
  });
});
