import { describe, expect, test } from "bun:test";
import { WoodchopperSinkCollecting } from "../src/woodchopper-sink-collecting.strategy";
import * as mocks from "./mocks";

describe("WoodchopperSinkCollecting", () => {
  test("write", () => {
    const sink = new WoodchopperSinkCollecting();

    sink.write(mocks.GenericLogEntryError);

    expect(sink.entries[0]).toEqual(mocks.GenericLogEntryError);
  });

  test("close - keeps the collected entries", () => {
    const sink = new WoodchopperSinkCollecting();

    sink.write(mocks.GenericLogEntryError);
    sink.close();

    expect(sink.entries[0]).toEqual(mocks.GenericLogEntryError);
  });
});
