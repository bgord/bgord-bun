import { describe, expect, jest, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { GracefulShutdown, type ServerType } from "../src/graceful-shutdown.service";
import { LoggerNoopAdapter } from "../src/logger-noop.adapter";
import { SleeperNoopAdapter } from "../src/sleeper-noop.adapter";
import { SleeperSystemAdapter } from "../src/sleeper-system.adapter";
import * as mocks from "./mocks";

const Logger = new LoggerNoopAdapter();
const Sleeper = new SleeperNoopAdapter();
const deps = { Logger, Sleeper };

const base = { operation: "shutdown", component: "infra" };

describe("GracefulShutdown", () => {
  test("exit - custom", async () => {
    using processExit = spyOn(process, "exit").mockImplementation(() => undefined as never);
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(exit.mock.calls).toEqual([[0]]);
    expect(processExit).not.toHaveBeenCalled();
  });

  test("handles SIGTERM correctly", async () => {
    using loggerInfo = spyOn(Logger, "info");
    using sleeperWait = spyOn(Sleeper, "wait");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(server.stop).toHaveBeenCalled();
    expect(sleeperWait).toHaveBeenCalledWith(tools.Duration.Seconds(5));
    expect(exit).toHaveBeenNthCalledWith(1, 0);
    expect(loggerInfo).toHaveBeenCalledWith({ message: "SIGTERM received", ...base });
    expect(loggerInfo).toHaveBeenCalledWith({ message: "HTTP server closed", ...base });
  });

  test("handles SIGINT correctly", async () => {
    using loggerInfo = spyOn(Logger, "info");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGINT");
    await mocks.turn();

    expect(server.stop).toHaveBeenCalled();
    expect(exit).toHaveBeenNthCalledWith(1, 0);
    expect(loggerInfo).toHaveBeenCalledWith({ message: "SIGINT received", ...base });
    expect(loggerInfo).toHaveBeenCalledWith({ message: "HTTP server closed", ...base });
  });

  test("handles unhandledRejection", async () => {
    using loggerError = spyOn(Logger, "error");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    await mocks.turn();

    expect(exit).toHaveBeenNthCalledWith(1, 1);
    expect(loggerError).toHaveBeenCalledWith({
      message: "UnhandledRejection received",
      error: new Error(mocks.IntentionalError),
      ...base,
    });
  });

  test("handles uncaughtException", async () => {
    using loggerError = spyOn(Logger, "error");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    await mocks.turn();

    expect(exit).toHaveBeenNthCalledWith(1, 1);
    expect(loggerError).toHaveBeenCalledWith({
      message: "UncaughtException received",
      error: new Error(mocks.IntentionalError),
      ...base,
    });
  });

  test("cleanup failure", async () => {
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    const cleanup = jest.fn().mockRejectedValue(new Error(mocks.IntentionalError));
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup, exit }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(server.stop).toHaveBeenCalled();
    expect(exit).toHaveBeenNthCalledWith(1, 0);
    expect(loggerError).toHaveBeenCalledWith({
      message: "Cleanup hook failed",
      error: new Error(mocks.IntentionalError),
      ...base,
    });
    expect(loggerInfo).toHaveBeenCalledWith({ message: "HTTP server closed", ...base });
  });

  test("idempotency", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    using loggerInfo = spyOn(Logger, "info");
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGTERM");
    process.emit("SIGTERM");
    await mocks.turn();

    expect(server.stop).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(loggerInfo).toHaveBeenNthCalledWith(1, { message: "SIGTERM received", ...base });
    expect(loggerInfo).toHaveBeenNthCalledWith(2, { message: "HTTP server closed", ...base });
  });

  test("server stop failure", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    using _ = spyOn(server, "stop").mockImplementation(mocks.throwIntentionalError);
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(loggerError).toHaveBeenCalledWith({
      message: "Server stop failed",
      error: new Error(mocks.IntentionalError),
      ...base,
    });
    expect(loggerInfo).not.toHaveBeenCalledWith({ message: "HTTP server closed", ...base });
  });

  test("server stop rejection", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    using _ = spyOn(server, "stop").mockRejectedValue(new Error(mocks.IntentionalError));
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(loggerError).toHaveBeenCalledWith({
      message: "Server stop failed",
      error: new Error(mocks.IntentionalError),
      ...base,
    });
    expect(loggerInfo).not.toHaveBeenCalledWith({ message: "HTTP server closed", ...base });
  });

  test("server stop - grace exceeded", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    using serverStop = spyOn(server, "stop").mockImplementation((force?: boolean) =>
      force ? Promise.resolve() : new Promise(() => {}),
    );
    using loggerWarn = spyOn(Logger, "warn");
    using sleeperWait = spyOn(Sleeper, "wait");
    new GracefulShutdown(deps, { cleanup: tools.noop, exit, grace: tools.Duration.Ms(1) }).applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(sleeperWait).toHaveBeenCalledWith(tools.Duration.Ms(1));
    expect(serverStop).toHaveBeenNthCalledWith(1);
    expect(serverStop).toHaveBeenNthCalledWith(2, true);
    expect(exit.mock.calls).toEqual([[0]]);
    expect(loggerWarn).toHaveBeenCalledWith({ message: "Server stop grace exceeded", ...base });
  });

  test("drains before cleanup", async () => {
    const order: Array<string> = [];
    const cleanup = jest.fn(() => {
      order.push("cleanup");
    });
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    const gs = new GracefulShutdown({ Logger, Sleeper: new SleeperSystemAdapter() }, { cleanup, exit });
    using _ = spyOn(server, "stop").mockImplementation(async () => {
      await mocks.turn();
      order.push("stop");
    });
    gs.applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();
    await mocks.turn();

    expect(order).toEqual(["stop", "cleanup"]);
  });

  test("exit - default", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const gs = new GracefulShutdown(deps, { cleanup: tools.noop });
    using exit = spyOn(process, "exit").mockImplementation(() => undefined as never);
    gs.applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(exit).toHaveBeenCalledWith(0);
  });

  test("unhandledRejection - exit code", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown(deps, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("unhandledRejection", "reason");
    await mocks.turn();

    expect(exit).toHaveBeenNthCalledWith(1, 1);
  });

  test("fatal handlers stay registered after the first event", async () => {
    const ownLogger = new LoggerNoopAdapter();
    using loggerError = spyOn(ownLogger, "error");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn();
    new GracefulShutdown({ Logger: ownLogger, Sleeper }, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    await mocks.turn();

    expect(loggerError).toHaveBeenCalledTimes(4);
  });

  test("logger closing", async () => {
    const order: Array<string> = [];
    using loggerClose = spyOn(Logger, "close").mockImplementation(() => order.push("close"));
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = jest.fn(() => order.push("exit"));
    const gs = new GracefulShutdown(deps, { cleanup: tools.noop, exit });
    gs.applyTo(server);

    process.emit("SIGTERM");
    await mocks.turn();

    expect(loggerClose).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["close", "exit"]);
  });
});
