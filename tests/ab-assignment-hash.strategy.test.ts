import { describe, expect, test } from "bun:test";
import { AbAssignmentHashStrategy } from "../src/ab-assignment-hash.strategy";
import { HashContentSha256Strategy } from "../src/hash-content-sha256.strategy";
import { SubjectRequestResolver } from "../src/subject-request-resolver.vo";
import { SubjectSegmentFixedStrategy } from "../src/subject-segment-fixed.strategy";
import { SubjectSegmentUserStrategy } from "../src/subject-segment-user.strategy";
import * as mocks from "./mocks";
import { RequestContextBuilder } from "./request-context-builder";

const subject = new SubjectRequestResolver(
  [new SubjectSegmentFixedStrategy("test-exp"), new SubjectSegmentUserStrategy()],
  { HashContent: new HashContentSha256Strategy() },
);

const strategy = new AbAssignmentHashStrategy(mocks.abVariants, subject);

describe("AbAssignmentHashStrategy", () => {
  test("happy path", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.userId).build();

    expect(await strategy.assign(context)).toEqual(mocks.controlVariant);
  });

  test("idempotence", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.anotherUserId).build();

    expect(await strategy.assign(context)).toEqual(await strategy.assign(context));
  });

  test("empty context", async () => {
    const context = new RequestContextBuilder().withUserId(undefined).build();

    expect(await strategy.assign(context)).toEqual(mocks.treatmentVariant);
  });
});
