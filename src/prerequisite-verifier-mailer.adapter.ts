import type { MailerPort } from "./mailer.port";
import {
  PrerequisiteVerification,
  type PrerequisiteVerificationResult,
  type PrerequisiteVerifierPort,
} from "./prerequisite-verifier.port";

type Dependencies = { Mailer: MailerPort };

export class PrerequisiteVerifierMailerAdapter implements PrerequisiteVerifierPort {
  constructor(private readonly deps: Dependencies) {}

  async verify(): Promise<PrerequisiteVerificationResult> {
    try {
      if (await this.deps.Mailer.verify()) return PrerequisiteVerification.success;
      return PrerequisiteVerification.failure("Mailer not verified");
    } catch (error) {
      return PrerequisiteVerification.failure(error);
    }
  }

  get kind(): string {
    return "mailer";
  }
}
