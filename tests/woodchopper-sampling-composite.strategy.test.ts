import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { LogLevelEnum } from "../src/logger.port";
import { WoodchopperSamplingComposite } from "../src/woodchopper-sampling-composite.strategy";
import { WoodchopperSamplingEveryNth } from "../src/woodchopper-sampling-every-nth.strategy";
import { WoodchopperSamplingPassLevel } from "../src/woodchopper-sampling-pass-level.strategy";
import * as mocks from "./mocks";

const two = tools.Int.positive(2);

describe("WoodchopperSamplingComposite", () => {
  test("decide - every n-th", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);

    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(true);
  });

  test("decide - error and warn", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);

    expect(sampling.decide(mocks.GenericLogEntryError)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryWarn)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryError)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryWarn)).toEqual(true);
  });

  test("decide - mixed", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);

    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(sampling.decide(mocks.GenericLogEntryError)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryWarn)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
  });
});
