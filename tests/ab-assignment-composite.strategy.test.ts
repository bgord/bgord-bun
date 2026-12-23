import { describe, expect, test } from "bun:test";
import { AbAssignmentCompositeStrategy } from "../src/ab-assignment-composite.strategy";
import { AbAssignmentFixedStrategy } from "../src/ab-assignment-fixed.strategy";
import { AbAssignmentHashStrategy } from "../src/ab-assignment-hash.strategy";
import { AbAssignmentQueryStrategy } from "../src/ab-assignment-query.strategy";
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

const query = new AbAssignmentQueryStrategy(mocks.abVariants, "ab-variant");
const fixed = new AbAssignmentFixedStrategy(mocks.treatmentVariant);
const hash = new AbAssignmentHashStrategy(mocks.abVariants, subject);

describe("AbAssignmentCompositeStrategy", () => {
  test("happy path - first", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.userId).build();
    const strategy = new AbAssignmentCompositeStrategy([fixed, hash]);

    expect(await strategy.assign(context)).toEqual(mocks.treatmentVariant);
  });

  test("happy path - second", async () => {
    const context = new RequestContextBuilder().withUserId(mocks.userId).build();
    const strategy = new AbAssignmentCompositeStrategy([query, hash]);

    expect(await strategy.assign(context)).toEqual(mocks.controlVariant);
  });

  test("happy path - query", async () => {
    const context = new RequestContextBuilder()
      .withUserId(mocks.userId)
      .withQuery({ "ab-variant": "treatment" })
      .build();
    const strategy = new AbAssignmentCompositeStrategy([query, hash]);

    expect(await strategy.assign(context)).toEqual(mocks.treatmentVariant);
  });

  test("undefined", async () => {
    const context = new RequestContextBuilder().build();
    const composite = new AbAssignmentCompositeStrategy([query]);

    expect(await composite.assign(context)).toEqual(undefined);
  });

  test("no strategies", () => {
    expect(() => new AbAssignmentCompositeStrategy([])).toThrow("ab.assignment.composite.strategies.min");
  });
});
