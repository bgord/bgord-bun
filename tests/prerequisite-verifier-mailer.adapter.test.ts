import { describe, expect, spyOn, test } from "bun:test";
import { MailerNoopAdapter } from "../src/mailer-noop.adapter";
import { PrerequisiteVerifierMailerAdapter } from "../src/prerequisite-verifier-mailer.adapter";
import { PrerequisiteVerification } from "../src/prerequisite-verifier.port";
import * as mocks from "./mocks";

const Mailer = new MailerNoopAdapter();
const prerequisite = new PrerequisiteVerifierMailerAdapter({ Mailer });

describe("PrerequisiteVerifierMailerAdapter", () => {
  test("success", async () => {
    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
  });

  test("failure", async () => {
    using _ = spyOn(Mailer, "verify").mockRejectedValue(mocks.IntentionalError);

    expect(await prerequisite.verify()).toMatchObject(
      PrerequisiteVerification.failure(mocks.IntentionalError),
    );
  });

  test("failure - not verified", async () => {
    using _ = spyOn(Mailer, "verify").mockResolvedValue(false);

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure("Mailer not verified"));
  });

  test("kind", () => {
    expect(prerequisite.kind).toEqual("mailer");
  });
});
