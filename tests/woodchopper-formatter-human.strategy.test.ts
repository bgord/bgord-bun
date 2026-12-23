import { describe, expect, test } from "bun:test";
import { WoodchopperFormatterHuman } from "../src/woodchopper-formatter-human.strategy";
import * as mocks from "./mocks";

describe("WoodchopperFormatterHuman", () => {
  test("format", () => {
    expect(new WoodchopperFormatterHuman().format(mocks.GenericLogEntryError)).toEqualIgnoringWhitespace(
      `{
        "app": "woodchopper",
        "component": "infra",
        "environment": "local",
        "level": "error",
        "message": "message",
        "operation": "test",
        "timestamp": "2023-11-14T22:13:20.000Z"
      }\n`,
    );
  });
});
