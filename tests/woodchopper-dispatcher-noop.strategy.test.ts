import { describe, expect, test } from "bun:test";
import { WoodchopperDispatcherNoop } from "../src/woodchopper-dispatcher-noop.strategy";
import * as mocks from "./mocks";

const dispatcher = new WoodchopperDispatcherNoop();

describe("WoodchopperDispatcherNoop", () => {
  test("dispatch", () => {
    expect(dispatcher.dispatch(mocks.GenericLogEntryError)).toEqual(true);
  });

  test("close", () => {
    expect(() => dispatcher.close()).not.toThrow();
  });
});
