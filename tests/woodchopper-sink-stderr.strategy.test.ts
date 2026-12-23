import { describe, expect, jest, spyOn, test } from "bun:test";
import { WoodchopperFormatterJson } from "../src/woodchopper-formatter-json.strategy";
import { WoodchopperSinkStderr } from "../src/woodchopper-sink-stderr.strategy";
import * as mocks from "./mocks";

describe("WoodchopperSinkStderr", () => {
  test("write - json", () => {
    using processStderrWrite = spyOn(process.stderr, "write").mockImplementation(jest.fn());

    new WoodchopperSinkStderr(new WoodchopperFormatterJson()).write(mocks.GenericLogEntryError);

    expect(processStderrWrite).toHaveBeenCalledWith(
      '{"app":"woodchopper","component":"infra","environment":"local","level":"error","message":"message","operation":"test","timestamp":"2023-11-14T22:13:20.000Z"}\n',
    );
  });

  test("close", () => {
    const sink = new WoodchopperSinkStderr(new WoodchopperFormatterJson());

    expect(() => sink.close()).not.toThrow();
  });
});
