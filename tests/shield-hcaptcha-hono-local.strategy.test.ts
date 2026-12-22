import { describe, expect, spyOn, test } from "bun:test";
import { Hono } from "hono";
import { HCaptchaVerifierAdapter } from "../src/hcaptcha-verifier.adapter";
import { ShieldHcaptchaLocalHonoStrategy } from "../src/shield-hcaptcha-hono-local.strategy";
import * as mocks from "./mocks";

const HCaptchaVerifier = new HCaptchaVerifierAdapter();

const shield = new ShieldHcaptchaLocalHonoStrategy({ HCaptchaVerifier });

const app = new Hono().use("/secure", shield.handle()).post("/secure", () => new Response("OK"));

describe("ShieldHcaptchaLocalStrategy", () => {
  test("happy path", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({
      success: true,
      hostname: "local-pass",
    });

    const response = await app.request("/secure", { method: "POST", body: new FormData() });

    expect(response.status).toEqual(200);
    expect(await response.text()).toEqual("OK");
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      "10000000-aaaa-bbbb-cccc-000000000001",
    );
  });

  test("failure - known error", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockResolvedValue({ success: false });

    const response = await app.request("/secure", { method: "POST", body: new FormData() });

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual("shield.hcaptcha.local.rejected");
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      "10000000-aaaa-bbbb-cccc-000000000001",
    );
  });

  test("failure - unknown error", async () => {
    using hcaptchaVerify = spyOn(HCaptchaVerifier, "verify").mockImplementation(
      mocks.throwIntentionalErrorAsync,
    );

    const response = await app.request("/secure", { method: "POST", body: new FormData() });

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual("shield.hcaptcha.local.rejected");
    expect(hcaptchaVerify).toHaveBeenCalledWith(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      "10000000-aaaa-bbbb-cccc-000000000001",
    );
  });
});
