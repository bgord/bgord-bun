import type { HCaptchaSecretKeyType } from "./hcaptcha-secret-key.vo";
import type {
  HCaptchaTokenType,
  HCaptchaVerificationResult,
  HCaptchaVerifierPort,
} from "./hcaptcha-verifier.port";

export const HCaptchaVerifierAdapterError = { Error: "hcaptcha.verifier.adapter.error" };

export class HCaptchaVerifierAdapter implements HCaptchaVerifierPort {
  async verify(secret: HCaptchaSecretKeyType, token: HCaptchaTokenType): Promise<HCaptchaVerificationResult> {
    const body = new URLSearchParams({ secret, response: token });

    const response = await fetch("https://hcaptcha.com/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!response.ok) throw new Error(HCaptchaVerifierAdapterError.Error);

    return response.json();
  }
}
