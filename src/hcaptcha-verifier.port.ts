import type { HCaptchaSecretKeyType } from "./hcaptcha-secret-key.vo";

export type HCaptchaTokenType = string;

export type HCaptchaVerificationResult = {
  success: boolean;
  hostname?: string;
  "error-codes"?: ReadonlyArray<string>;
};

export interface HCaptchaVerifierPort {
  verify(secret: HCaptchaSecretKeyType, token: HCaptchaTokenType): Promise<HCaptchaVerificationResult>;
}
