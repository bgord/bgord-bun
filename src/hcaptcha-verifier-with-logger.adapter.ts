import type { ClockPort } from "./clock.port";
import { CorrelationStorage } from "./correlation-storage.service";
import type { HCaptchaSecretKeyType } from "./hcaptcha-secret-key.vo";
import type {
  HCaptchaTokenType,
  HCaptchaVerificationResult,
  HCaptchaVerifierPort,
} from "./hcaptcha-verifier.port";
import type { LoggerPort } from "./logger.port";
import { Stopwatch } from "./stopwatch.service";

type Dependencies = { Logger: LoggerPort; Clock: ClockPort; inner: HCaptchaVerifierPort };

export class HCaptchaVerifierWithLoggerAdapter implements HCaptchaVerifierPort {
  // Caused by the server configuration, not by the visitor
  private static readonly MISCONFIGURATION_CODES = [
    "missing-input-secret",
    "invalid-input-secret",
    "sitekey-secret-mismatch",
    "not-using-dummy-passcode",
  ];

  private readonly base = { component: "infra", operation: "hcaptcha_verifier" };

  constructor(private readonly deps: Dependencies) {}

  async verify(secret: HCaptchaSecretKeyType, token: HCaptchaTokenType): Promise<HCaptchaVerificationResult> {
    const duration = new Stopwatch(this.deps);

    try {
      const result = await this.deps.inner.verify(secret, token);

      const codes = result["error-codes"]?.filter((code) =>
        HCaptchaVerifierWithLoggerAdapter.MISCONFIGURATION_CODES.includes(code),
      );

      if (codes?.length) {
        this.deps.Logger.error({
          message: "HCaptcha verifier misconfigured",
          correlationId: CorrelationStorage.get(),
          metadata: { codes, duration: duration.stop() },
          ...this.base,
        });
      }

      return result;
    } catch (error) {
      this.deps.Logger.error({
        message: "HCaptcha verifier error",
        correlationId: CorrelationStorage.get(),
        error,
        metadata: { duration: duration.stop() },
        ...this.base,
      });

      throw error;
    }
  }
}
