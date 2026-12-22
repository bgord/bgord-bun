import {
  PrerequisiteVerification,
  type PrerequisiteVerificationResult,
  type PrerequisiteVerifierPort,
} from "./prerequisite-verifier.port";
import type { SmsPort } from "./sms.port";

type Dependencies = { Sms: SmsPort };

export class PrerequisiteVerifierSmsAdapter implements PrerequisiteVerifierPort {
  constructor(private readonly deps: Dependencies) {}

  async verify(): Promise<PrerequisiteVerificationResult> {
    try {
      if (await this.deps.Sms.verify()) return PrerequisiteVerification.success;
      return PrerequisiteVerification.failure("SMS not verified");
    } catch (error) {
      return PrerequisiteVerification.failure(error);
    }
  }

  get kind(): string {
    return "sms";
  }
}
