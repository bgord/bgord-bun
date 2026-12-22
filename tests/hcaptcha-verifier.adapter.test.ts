import { describe, expect, spyOn, test } from "bun:test";
import { HCaptchaVerifierAdapter } from "../src/hcaptcha-verifier.adapter";
import { ShieldHcaptchaLocalHonoStrategy } from "../src/shield-hcaptcha-hono-local.strategy";
import * as mocks from "./mocks";

const INVALID_TOKEN = "invalid-token";

const adapter = new HCaptchaVerifierAdapter();

describe("HCaptchaVerifierAdapter", () => {
  test("verify - happy path", async () => {
    using globalFetch = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ success: true }));

    const result = await adapter.verify(
      ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
      ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
    );

    expect(result).toEqual({ success: true });
    expect(globalFetch).toHaveBeenCalledWith("https://hcaptcha.com/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
        response: ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
      }),
    });
  });

  test("verify - failure - hcaptcha rejected token", async () => {
    using globalFetch = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ success: false }));

    const result = await adapter.verify(ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"], INVALID_TOKEN);

    expect(result).toEqual({ success: false });
    expect(globalFetch).toHaveBeenCalledWith("https://hcaptcha.com/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
        response: INVALID_TOKEN,
      }),
    });
  });

  test("verify - failure - empty token", async () => {
    using globalFetch = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ success: false }));

    const result = await adapter.verify(ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"], "");

    expect(result).toEqual({ success: false });
    expect(globalFetch).toHaveBeenCalledWith("https://hcaptcha.com/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
        response: "",
      }),
    });
  });

  test("verify - failure - http error", async () => {
    using _ = spyOn(globalThis, "fetch").mockResolvedValue(new Response("error", { status: 500 }));

    await expect(async () =>
      adapter.verify(
        ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
        ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
      ),
    ).toThrow("hcaptcha.verifier.adapter.error");
  });

  test("verify - failure - network error", async () => {
    using _ = spyOn(globalThis, "fetch").mockRejectedValue(mocks.IntentionalError);

    await expect(async () =>
      adapter.verify(
        ShieldHcaptchaLocalHonoStrategy["SECRET_KEY_LOCAL"],
        ShieldHcaptchaLocalHonoStrategy["TOKEN_LOCAL"],
      ),
    ).toThrow(mocks.IntentionalError);
  });
});
