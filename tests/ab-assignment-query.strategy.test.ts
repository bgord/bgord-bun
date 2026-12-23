import { describe, expect, test } from "bun:test";
import { AbAssignmentQueryStrategy } from "../src/ab-assignment-query.strategy";
import * as mocks from "./mocks";
import { RequestContextBuilder } from "./request-context-builder";

const strategy = new AbAssignmentQueryStrategy(mocks.abVariants, "ab-override");

describe("AbAssignmentQueryStrategy", () => {
  test("happy path", async () => {
    const context = new RequestContextBuilder().withQuery({ "ab-override": "treatment" }).build();

    expect(await strategy.assign(context)).toEqual(mocks.treatmentVariant);
  });

  test("unknown variant", async () => {
    const context = new RequestContextBuilder().withQuery({ "ab-override": "unknown" }).build();

    expect(await strategy.assign(context)).toEqual(undefined);
  });

  test("no query params", async () => {
    const context = new RequestContextBuilder().build();

    expect(await strategy.assign(context)).toEqual(undefined);
  });
});
