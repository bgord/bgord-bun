import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { RedactorComposite } from "../src/redactor-composite.strategy";
import { RedactorErrorCauseDepthLimit } from "../src/redactor-error-cause-depth-limit.strategy";
import { RedactorErrorStackHide } from "../src/redactor-error-stack-hide.strategy";
import { RedactorMask } from "../src/redactor-mask.strategy";
import { RedactorMetadataCompactArray } from "../src/redactor-metadata-compact-array.strategy";
import { RedactorMetadataCompactObject } from "../src/redactor-metadata-compact-object.strategy";
import { RedactorNoop } from "../src/redactor-noop.strategy";
import * as mocks from "./mocks";

describe("RedactorComposite", () => {
  test("redact", () => {
    const redactor = new RedactorComposite([
      new RedactorNoop(),
      new RedactorMask(),
      new RedactorMetadataCompactArray({ maxItems: tools.Int.positive(2) }),
      new RedactorMetadataCompactObject({ maxKeys: tools.Int.positive(3) }),
      new RedactorErrorStackHide(),
      new RedactorErrorCauseDepthLimit(tools.Int.nonNegative(1)),
    ]);

    const error = new Error(mocks.IntentionalError);
    const first = new Error(mocks.IntentionalCause);
    const second = new Error(mocks.IntentionalCause);
    error.cause = first;
    first.cause = second;

    const log = {
      message: "message",
      component: "infra",
      operation: "test",
      error: tools.ErrorNormalizer.normalize(error),
      timestamp: mocks.TIME_ZERO_PLAIN_DATE_TIME,
      metadata: {
        password: "secret",
        users: ["1", "2", "3"],
        types: { admin: true, user: true, api: true, bots: true },
      },
    };

    expect(redactor.redact(log)).toEqual({
      ...log,
      error: {
        ...mocks.IntentionalErrorNormalized,
        stack: undefined,
        cause: { message: mocks.IntentionalCause, name: "Error" },
      },
      // @ts-expect-error Changed schema assertion
      metadata: { password: "***", users: { length: 3, type: "Array" }, types: { type: "Object", keys: 4 } },
    });
  });
});
