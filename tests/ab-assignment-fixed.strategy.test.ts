import { describe, expect, test } from "bun:test";
import { AbAssignmentFixedStrategy } from "../src/ab-assignment-fixed.strategy";
import * as mocks from "./mocks";
import { RequestContextBuilder } from "./request-context-builder";

const strategy = new AbAssignmentFixedStrategy(mocks.controlVariant);

describe("AbAssignmentFixedStrategy", () => {
  test("happy path", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.userId).build();

    expect(await strategy.assign(context)).toEqual(mocks.controlVariant);
  });

  test("empty context", async () => {
    const context = new RequestContextBuilder().withUserId(undefined).build();

    expect(await strategy.assign(context)).toEqual(mocks.controlVariant);
  });
});
