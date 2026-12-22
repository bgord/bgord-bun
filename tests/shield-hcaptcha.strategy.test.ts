import { describe, expect, spyOn, test } from "bun:test";
import { HCaptchaVerifierAdapter } from "../src/hcaptcha-verifier.adapter";
import { ShieldHcaptchaLocalHonoStrategy } from "../src/shield-hcaptcha-hono-local.strategy";
import { ShieldHcaptchaStrategy, ShieldHcaptchaStrategyField } from "../src/shield-hcaptcha.strategy";
import * as mocks from "./mocks";
import { RequestContextBuilder } from "./request-context-builder";

const INVALID_TOKEN = "invalid-token";

const HCaptchaVerifier = new HCaptchaVerifierAdapter();

const strategy = new ShieldHcaptchaStrategy(
  {
    secretKey: ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
    hostname: ShieldHcaptchaLocalHonoStrategy["HOSTNAME_LOCAL"],
  },
  { HCaptchaVerifier },
);

const valid = new FormData();
valid.set(ShieldHcaptchaStrategyField, ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"]);

const invalid = new FormData();
invalid.set(ShieldHcaptchaStrategyField, INVALID_TOKEN);

describe("ShieldHcaptchaStrategy", () => {
  test("happy path", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: ShieldHcaptchaLocalHonoStrategy["HOSTNAME_LOCAL"],
    });
    const context = new RequestContextBuilder().withForm(valid).build();

    expect(await strategy.evaluate(context)).toEqual(true);
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
    );
  });

  test("failure - known error", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: false,
      hostname: "local-pass",
    });
    const context = new RequestContextBuilder().withForm(invalid).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      INVALID_TOKEN,
    );
  });

  test("happy path - json body fallback", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: ShieldHcaptchaLocalHonoStrategy["HOSTNAME_LOCAL"],
    });
    const context = new RequestContextBuilder()
      .withJson({ [ShieldHcaptchaStrategyField]: ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"] })
      .build();

    expect(await strategy.evaluate(context)).toEqual(true);
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
    );
  });

  test("failure - non-string json token", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: ShieldHcaptchaLocalHonoStrategy["HOSTNAME_LOCAL"],
    });
    const context = new RequestContextBuilder().withJson({ [ShieldHcaptchaStrategyField]: 123 }).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).not.toHaveBeenCalled();
  });

  test("failure - non-string form token", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: ShieldHcaptchaLocalHonoStrategy["HOSTNAME_LOCAL"],
    });
    const form = new FormData();
    form.set(ShieldHcaptchaStrategyField, new File([INVALID_TOKEN], "token.txt"));
    const context = new RequestContextBuilder().withForm(form).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).not.toHaveBeenCalled();
  });

  test("failure - missing token", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({ success: false });
    const context = new RequestContextBuilder().withForm(new FormData()).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).not.toHaveBeenCalled();
  });

  test("failure - foreign hostname", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: "evil.example",
    });
    const context = new RequestContextBuilder().withForm(valid).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).toHaveBeenCalled();
  });

  test("failure - missing hostname", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({ success: true });
    const context = new RequestContextBuilder().withForm(valid).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).toHaveBeenCalled();
  });

  test("failure - unknown error", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockImplementation(mocks.throwIntentionalError);
    const context = new RequestContextBuilder().withForm(valid).build();

    expect(await strategy.evaluate(context)).toEqual(false);
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
    );
  });
});
