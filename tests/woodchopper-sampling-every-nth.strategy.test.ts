import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { WoodchopperSamplingEveryNth } from "../src/woodchopper-sampling-every-nth.strategy";
import * as mocks from "./mocks";

describe("WoodchopperSamplingEveryNth", () => {
  test("decide - every n-th", () => {
    const sampling = new WoodchopperSamplingEveryNth({ n: tools.Int.positive(2) });

    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(true);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(sampling.decide(mocks.GenericLogEntryInfo)).toEqual(true);
  });
});
