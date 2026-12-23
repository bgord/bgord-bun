import { describe, expect, jest, spyOn, test } from "bun:test";
import { LogLevelEnum } from "../src/logger.port";
import { NodeEnvironmentEnum } from "../src/node-env.vo";
import { WoodchopperFormatterJson } from "../src/woodchopper-formatter-json.strategy";
import { WoodchopperSinkBufferedStderr } from "../src/woodchopper-sink-buffered-stderr.strategy";
import * as mocks from "./mocks";

const entry = {
  app: "woodchopper",
  component: "infra",
  environment: NodeEnvironmentEnum.local,
  level: LogLevelEnum.info,
  message: "message",
  operation: "test",
  timestamp: mocks.TIME_ZERO_PLAIN_DATE_TIME,
};

const output =
  '{"app":"woodchopper","component":"infra","environment":"local","level":"info","message":"message","operation":"test","timestamp":"2023-11-14T22:13:20.000Z"}\n';

const formatter = new WoodchopperFormatterJson();

describe("WoodchopperSinkBufferedStderr", () => {
  test("write - single entry within the turn", async () => {
    using processStderrWrite = spyOn(process.stderr, "write").mockImplementation(jest.fn());

    const sink = new WoodchopperSinkBufferedStderr(formatter);

    sink.write(entry);
    await mocks.turn();

    expect(processStderrWrite).toHaveBeenCalledTimes(1);
    expect(processStderrWrite).toHaveBeenCalledWith(output);
  });
});
