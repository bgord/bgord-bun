import { describe, expect, spyOn, test } from "bun:test";
import os from "node:os";
import { PrerequisiteVerifierOsAdapter } from "../src/prerequisite-verifier-os.adapter";
import { PrerequisiteVerification } from "../src/prerequisite-verifier.port";

const accepted = ["Darwin", "Linux"];

describe("PrerequisiteVerifierOsAdapter", () => {
  test("success", async () => {
    const prerequisite = new PrerequisiteVerifierOsAdapter({ accepted });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
  });

  test("failure", async () => {
    using _ = spyOn(os, "type").mockReturnValue("Darwin");
    const prerequisite = new PrerequisiteVerifierOsAdapter({ accepted: ["Nokia", "Samsung"] });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure("Unacceptable os: Darwin"));
  });

  test("kind", () => {
    const prerequisite = new PrerequisiteVerifierOsAdapter({ accepted });

    expect(prerequisite.kind).toEqual("os");
  });
});
