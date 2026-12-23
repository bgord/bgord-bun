import { describe, expect, test } from "bun:test";
import * as mocks from "./mocks";

const invariant = new mocks.SampleInvariant();

describe("Invariant", () => {
  test("passes", async () => {
    expect(invariant.passes({ threshold: 15 })).toEqual(false);
    expect(invariant.passes({ threshold: 10 })).toEqual(true);
  });

  test("enforce - success", async () => {
    await expect(async () => invariant.enforce({ threshold: 5 })).not.toThrow();
  });

  test("enforce - returns the config", async () => {
    const config = { threshold: 5 };

    const result = invariant.enforce(config);

    expect(result).toBe(config);
  });

  test("enforce - failure", async () => {
    await expect(async () => invariant.enforce({ threshold: 15 })).toThrow(invariant.error);
  });

  test("enforce - failure carries the message", async () => {
    await expect(async () => invariant.enforce({ threshold: 15 })).toThrow("SampleInvariant failed");
  });

  test("throw - carries the message", async () => {
    expect(() => invariant.throw()).toThrow("SampleInvariant failed");
  });
});
