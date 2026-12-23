import { describe, expect, test } from "bun:test";
import { WoodchopperSinkNoop } from "../src/woodchopper-sink-noop.strategy";
import * as mocks from "./mocks";

describe("WoodchopperSinkNoop", () => {
  test("write", () => {
    const sink = new WoodchopperSinkNoop();

    expect(() => sink.write(mocks.GenericLogEntryError)).not.toThrow();
  });

  test("close", () => {
    const sink = new WoodchopperSinkNoop();

    expect(() => sink.close()).not.toThrow();
  });
});
