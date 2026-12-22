import os from "node:os";
import {
  PrerequisiteVerification,
  type PrerequisiteVerificationResult,
  type PrerequisiteVerifierPort,
} from "./prerequisite-verifier.port";

type Config = { accepted: ReadonlyArray<string> };

export class PrerequisiteVerifierOsAdapter implements PrerequisiteVerifierPort {
  constructor(private readonly config: Config) {}

  async verify(): Promise<PrerequisiteVerificationResult> {
    const type = os.type();

    if (this.config.accepted.map((given) => given.toLowerCase()).includes(type.toLowerCase())) {
      return PrerequisiteVerification.success;
    }
    return PrerequisiteVerification.failure(`Unacceptable os: ${type}`);
  }

  get kind(): string {
    return "os";
  }
}
