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

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(cleanup: () => Promise<void> | void = tools.noop) {
  const server = { stop: jest.fn() } as unknown as ServerType;
  const exitCalls: Array<number> = [];
  const exit = ((code: number) => exitCalls.push(code)) as unknown as (code: number) => never;
  const gs = new GracefulShutdown(deps, { cleanup, exit });

  return { server, gs, exitCalls };
}

describe("GracefulShutdown", () => {
  test("exit - custom", async () => {
    using exit = spyOn(process, "exit").mockImplementation(() => undefined as never);
    const { server, gs, exitCalls } = setup();
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(exitCalls).toEqual([0]);
    expect(exit).not.toHaveBeenCalled();
  });

  test("handles SIGTERM correctly", async () => {
    using loggerInfo = spyOn(Logger, "info");
    using sleeperWait = spyOn(Sleeper, "wait");
    const { server, gs, exitCalls } = setup();

    gs.applyTo(server);
    process.emit("SIGTERM");
    await tick();

    expect(server.stop).toHaveBeenCalled();
    expect(sleeperWait).toHaveBeenCalledWith(tools.Duration.Seconds(5));
    expect(exitCalls[0]).toEqual(0);
    expect(loggerInfo).toHaveBeenCalledWith({
      message: "SIGTERM received",
      operation: "shutdown",
      component: "infra",
    });
    expect(loggerInfo).toHaveBeenCalledWith({
      message: "HTTP server closed",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("handles SIGINT correctly", async () => {
    using loggerInfo = spyOn(Logger, "info");
    const { server, gs, exitCalls } = setup();

    gs.applyTo(server);
    process.emit("SIGINT");
    await tick();

    expect(server.stop).toHaveBeenCalled();
    expect(exitCalls[0]).toEqual(0);
    expect(loggerInfo).toHaveBeenCalledWith({
      message: "SIGINT received",
      operation: "shutdown",
      component: "infra",
    });
    expect(loggerInfo).toHaveBeenCalledWith({
      message: "HTTP server closed",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("handles unhandledRejection", async () => {
    using loggerError = spyOn(Logger, "error");
    const { server, gs, exitCalls } = setup();
    gs.applyTo(server);

    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    await tick();

    expect(exitCalls[0]).toEqual(1);
    expect(loggerError).toHaveBeenCalledWith({
      message: "UnhandledRejection received",
      operation: "shutdown",
      component: "infra",
      error: new Error(mocks.IntentionalError),
    });
  });

  test("handles uncaughtException", async () => {
    using loggerError = spyOn(Logger, "error");
    const { server, gs, exitCalls } = setup();
    gs.applyTo(server);

    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    await tick();

    expect(exitCalls[0]).toEqual(1);
    expect(loggerError).toHaveBeenCalledWith({
      message: "UncaughtException received",
      operation: "shutdown",
      component: "infra",
      error: new Error(mocks.IntentionalError),
    });
  });

  test("cleanup failure", async () => {
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    const cleanup = jest.fn().mockRejectedValue(new Error(mocks.IntentionalError));
    const { server, gs, exitCalls } = setup(cleanup);
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(server.stop).toHaveBeenCalled();
    expect(exitCalls[0]).toEqual(0);
    expect(loggerError).toHaveBeenCalledWith({
      message: "Cleanup hook failed",
      operation: "shutdown",
      component: "infra",
      error: new Error(mocks.IntentionalError),
    });
    expect(loggerInfo).toHaveBeenCalledWith({
      message: "HTTP server closed",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("idempotency", async () => {
    const { server, gs, exitCalls } = setup();
    using loggerInfo = spyOn(Logger, "info");
    gs.applyTo(server);

    process.emit("SIGTERM");
    process.emit("SIGTERM");
    await tick();

    expect(server.stop).toHaveBeenCalledTimes(1);
    expect(exitCalls).toHaveLength(1);
    expect(loggerInfo).toHaveBeenNthCalledWith(1, {
      message: "SIGTERM received",
      component: "infra",
      operation: "shutdown",
    });
    expect(loggerInfo).toHaveBeenNthCalledWith(2, {
      message: "HTTP server closed",
      component: "infra",
      operation: "shutdown",
    });
  });

  test("server stop failure", async () => {
    const { server, gs } = setup();
    using _ = spyOn(server, "stop").mockImplementation(mocks.throwIntentionalError);
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(loggerError).toHaveBeenCalledWith({
      message: "Server stop failed",
      operation: "shutdown",
      component: "infra",
      error: new Error(mocks.IntentionalError),
    });
    expect(loggerInfo).not.toHaveBeenCalledWith({
      message: "HTTP server closed",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("server stop rejection", async () => {
    const { server, gs } = setup();
    using _ = spyOn(server, "stop").mockRejectedValue(new Error(mocks.IntentionalError));
    using loggerError = spyOn(Logger, "error");
    using loggerInfo = spyOn(Logger, "info");
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(loggerError).toHaveBeenCalledWith({
      message: "Server stop failed",
      operation: "shutdown",
      component: "infra",
      error: new Error(mocks.IntentionalError),
    });
    expect(loggerInfo).not.toHaveBeenCalledWith({
      message: "HTTP server closed",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("server stop - grace exceeded", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exitCalls: Array<number> = [];
    const exit = ((code: number) => exitCalls.push(code)) as unknown as (code: number) => never;
    using serverStop = spyOn(server, "stop").mockImplementation((force?: boolean) =>
      force ? Promise.resolve() : new Promise(() => {}),
    );
    using loggerWarn = spyOn(Logger, "warn");
    using sleeperWait = spyOn(Sleeper, "wait");
    new GracefulShutdown(deps, { cleanup: tools.noop, exit, grace: tools.Duration.Ms(1) }).applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(sleeperWait).toHaveBeenCalledWith(tools.Duration.Ms(1));
    expect(serverStop).toHaveBeenNthCalledWith(1);
    expect(serverStop).toHaveBeenNthCalledWith(2, true);
    expect(exitCalls).toEqual([0]);
    expect(loggerWarn).toHaveBeenCalledWith({
      message: "Server stop grace exceeded",
      operation: "shutdown",
      component: "infra",
    });
  });

  test("drains before cleanup", async () => {
    const order: Array<string> = [];
    const cleanup = jest.fn(() => {
      order.push("cleanup");
    });
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = (() => undefined) as unknown as (code: number) => never;
    const gs = new GracefulShutdown({ Logger, Sleeper: new SleeperSystemAdapter() }, { cleanup, exit });
    using _ = spyOn(server, "stop").mockImplementation(async () => {
      await tick();
      order.push("stop");
    });
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();
    await tick();

    expect(order).toEqual(["stop", "cleanup"]);
  });

  test("exit - default", async () => {
    const server = { stop: jest.fn() } as unknown as ServerType;
    const gs = new GracefulShutdown(deps, { cleanup: tools.noop });
    using exit = spyOn(process, "exit").mockImplementation(() => undefined as never);
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(exit).toHaveBeenCalledWith(0);
  });

  test("unhandledRejection - exit code", async () => {
    const { server, gs, exitCalls } = setup();
    gs.applyTo(server);

    process.emit("unhandledRejection", "reason");
    await tick();

    expect(exitCalls[0]).toEqual(1);
  });

  test("fatal handlers stay registered after the first event", async () => {
    const ownLogger = new LoggerNoopAdapter();
    using loggerError = spyOn(ownLogger, "error");
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = (() => undefined) as unknown as (code: number) => never;
    new GracefulShutdown({ Logger: ownLogger, Sleeper }, { cleanup: tools.noop, exit }).applyTo(server);

    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    process.emit("uncaughtException", new Error(mocks.IntentionalError));
    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    process.emit("unhandledRejection", new Error(mocks.IntentionalError), {});
    await tick();

    expect(loggerError).toHaveBeenCalledTimes(4);
  });

  test("logger closing", async () => {
    const order: Array<string> = [];
    using loggerClose = spyOn(Logger, "close").mockImplementation(() => order.push("close"));
    const server = { stop: jest.fn() } as unknown as ServerType;
    const exit = ((_code: number) => {
      order.push("exit");
    }) as unknown as (code: number) => never;
    const gs = new GracefulShutdown(deps, { cleanup: tools.noop, exit });
    gs.applyTo(server);

    process.emit("SIGTERM");
    await tick();

    expect(loggerClose).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["close", "exit"]);
  });
});
