import { describe, expect, test } from "bun:test";
import { WoodchopperFormatterJson } from "../src/woodchopper-formatter-json.strategy";
import * as mocks from "./mocks";

describe("WoodchopperFormatterJson", () => {
  test("format", () => {
    expect(new WoodchopperFormatterJson().format(mocks.GenericLogEntryError)).toEqual(
      '{"app":"woodchopper","component":"infra","environment":"local","level":"error","message":"message","operation":"test","timestamp":"2023-11-14T22:13:20.000Z"}\n',
    );
  });
});
