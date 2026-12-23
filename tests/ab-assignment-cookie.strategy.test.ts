import { describe, expect, test } from "bun:test";
import { AbAssignmentCookieStrategy } from "../src/ab-assignment-cookie.strategy";
import * as mocks from "./mocks";
import { RequestContextBuilder } from "./request-context-builder";

const strategy = new AbAssignmentCookieStrategy(mocks.abVariants, "ab-override");

describe("AbAssignmentCookieStrategy", () => {
  test("happy path", async () => {
    const context = new RequestContextBuilder().withCookie("ab-override", "treatment").build();

    expect(await strategy.assign(context)).toEqual(mocks.treatmentVariant);
  });

  test("unknown variant", async () => {
    const context = new RequestContextBuilder().withCookie("ab-override", "unknown").build();

    expect(await strategy.assign(context)).toEqual(undefined);
  });

  test("no cookie", async () => {
    const context = new RequestContextBuilder().build();

    expect(await strategy.assign(context)).toEqual(undefined);
  });
});
