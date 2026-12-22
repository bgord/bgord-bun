import type { HCaptchaSecretKeyType } from "./hcaptcha-secret-key.vo";
import type { HCaptchaVerifierPort } from "./hcaptcha-verifier.port";
import type { HasRequestForm, HasRequestJson } from "./request-context.port";

export const ShieldHcaptchaStrategyError = { Rejected: "shield.hcaptcha.rejected" };

export const ShieldHcaptchaStrategyField = "h-captcha-response";

export type ShieldHcaptchaConfig = { secretKey: HCaptchaSecretKeyType; hostname: string };

export type ShieldHcaptchaDependencies = { HCaptchaVerifier: HCaptchaVerifierPort };

export class ShieldHcaptchaStrategy {
  constructor(
    private readonly config: ShieldHcaptchaConfig,
    private readonly deps: ShieldHcaptchaDependencies,
  ) {}

  async evaluate(context: HasRequestForm & HasRequestJson): Promise<boolean> {
    try {
      const form = await context.request.form();
      const json = await context.request.json();

      const field = form.get(ShieldHcaptchaStrategyField);

      const fromForm = typeof field === "string" ? field : undefined;
      const fromJson = json[ShieldHcaptchaStrategyField];

      const token = fromForm ?? (typeof fromJson === "string" ? fromJson : undefined);

      if (!token) return false;

      const result = await this.deps.HCaptchaVerifier.verify(this.config.secretKey, token);

      if (!result.success) return false;
      if (result.hostname !== this.config.hostname) return false;

      return true;
    } catch {
      return false;
    }
  }
}
