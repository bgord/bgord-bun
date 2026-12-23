import { describe, expect, jest, spyOn, test } from "bun:test";
import { WoodchopperFormatterHuman } from "../src/woodchopper-formatter-human.strategy";
import { WoodchopperFormatterJson } from "../src/woodchopper-formatter-json.strategy";
import { WoodchopperSinkStdout } from "../src/woodchopper-sink-stdout.strategy";
import * as mocks from "./mocks";

describe("WoodchopperSinkStdout", () => {
  test("write - json", () => {
    using processStdoutWrite = spyOn(process.stdout, "write").mockImplementation(jest.fn());

    new WoodchopperSinkStdout(new WoodchopperFormatterJson()).write(mocks.GenericLogEntryError);

    expect(processStdoutWrite).toHaveBeenCalledWith(
      '{"app":"woodchopper","component":"infra","environment":"local","level":"error","message":"message","operation":"test","timestamp":"2023-11-14T22:13:20.000Z"}\n',
    );
  });

  test("write - human", () => {
    using processStdoutWrite = spyOn(process.stdout, "write").mockImplementation(jest.fn());

    new WoodchopperSinkStdout(new WoodchopperFormatterHuman()).write(mocks.GenericLogEntryError);

    expect(processStdoutWrite).toHaveBeenCalledWith(`{
  "app": "woodchopper",
  "component": "infra",
  "environment": "local",
  "level": "error",
  "message": "message",
  "operation": "test",
  "timestamp": "2023-11-14T22:13:20.000Z"
}\n`);
  });

  test("close", () => {
    const sink = new WoodchopperSinkStdout(new WoodchopperFormatterJson());

    expect(() => sink.close()).not.toThrow();
  });
});
