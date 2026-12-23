import { describe, expect, test } from "bun:test";
import { AbAssignmentCompositeStrategy } from "../src/ab-assignment-composite.strategy";
import { AbAssignmentHashStrategy } from "../src/ab-assignment-hash.strategy";
import { AbAssignmentQueryStrategy } from "../src/ab-assignment-query.strategy";
import { AbMiddleware } from "../src/ab.middleware";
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

const hash = new AbAssignmentHashStrategy(mocks.abVariants, subject);
const query = new AbAssignmentQueryStrategy(mocks.abVariants, "ab-variant");

const strategy = new AbAssignmentCompositeStrategy([query, hash]);

const ab = new AbMiddleware(strategy);

describe("AbMiddleware", () => {
  test("happy path", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.userId).build();

    expect(await ab.evaluate(context)).toEqual(mocks.controlVariant);
  });

  test("query", async () => {
    const context = new RequestContextBuilder()
      .withUserId(mocks.userId)
      .withQuery({ "ab-variant": "treatment" })
      .build();

    expect(await ab.evaluate(context)).toEqual(mocks.treatmentVariant);
  });

  test("idempotence", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.anotherUserId).build();

    expect(await ab.evaluate(context)).toEqual(await ab.evaluate(context));
  });

  test("empty context", async () => {
    const context = new RequestContextBuilder().withUserId(undefined).build();

    expect(await ab.evaluate(context)).toEqual(mocks.treatmentVariant);
  });
});
