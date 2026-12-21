import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import { CorrelationId } from "../src/correlation-id.vo";
import { LogLevelEnum } from "../src/logger.port";
import { NodeEnvironmentEnum } from "../src/node-env.vo";
import { WoodchopperSamplingCorrelationId } from "../src/woodchopper-sampling-correlation-id.strategy";
import * as mocks from "./mocks";

const entryWithCorrelation = {
  app: "woodchopper",
  component: "infra",
  environment: NodeEnvironmentEnum.local,
  level: LogLevelEnum.info,
  message: "message",
  operation: "test",
  correlationId: v.parse(CorrelationId, "550e8400-e29b-41d4-a716-446655440000"),
  timestamp: mocks.TIME_ZERO_PLAIN_DATE_TIME,
};

const entryWithDifferentCorrelation = {
  ...entryWithCorrelation,
  correlationId: v.parse(CorrelationId, "550e8400-e29b-41d4-a716-446655440001"),
};

const entryWithoutCorrelation = {
  ...entryWithCorrelation,
  correlationId: undefined,
};

const two = tools.Int.positive(2);

describe("WoodchopperSamplingCorrelationId", () => {
  test("decide - determinism", () => {
    const strategy = new WoodchopperSamplingCorrelationId({ everyNth: two });

    const first = strategy.decide(entryWithCorrelation);
    const second = strategy.decide(entryWithCorrelation);
    const third = strategy.decide(entryWithCorrelation);

    expect(first).toEqual(second);
    expect(second).toEqual(third);
  });

  test("decide - different entries", () => {
    const strategy = new WoodchopperSamplingCorrelationId({ everyNth: two });

    const first = strategy.decide(entryWithCorrelation);
    const second = strategy.decide(entryWithDifferentCorrelation);

    expect(first).not.toEqual(undefined);
    expect(second).not.toEqual(undefined);
  });

  test("decide - true", () => {
    const strategy = new WoodchopperSamplingCorrelationId({ everyNth: two });

    expect(strategy.decide(entryWithCorrelation)).toEqual(true);
  });

  test("decide - false", () => {
    const strategy = new WoodchopperSamplingCorrelationId({ everyNth: two });

    expect(strategy.decide(entryWithDifferentCorrelation)).toEqual(false);
  });

  test("decide - false - no correlation id", () => {
    const strategy = new WoodchopperSamplingCorrelationId({ everyNth: two });

    expect(strategy.decide(entryWithoutCorrelation)).toEqual(false);
  });
});
