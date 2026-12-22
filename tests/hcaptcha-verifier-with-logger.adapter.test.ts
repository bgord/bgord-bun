import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { HCaptchaSecretKey } from "../src/hcaptcha-secret-key.vo";
import { HCaptchaVerifierWithLoggerAdapter } from "../src/hcaptcha-verifier-with-logger.adapter";
import { HCaptchaVerifierAdapter } from "../src/hcaptcha-verifier.adapter";
import { LoggerCollectingAdapter } from "../src/logger-collecting.adapter";
import * as mocks from "./mocks";

const secret = v.parse(HCaptchaSecretKey, "0x0000000000000000000000000000000000000000");
const token = "token";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);
const inner = new HCaptchaVerifierAdapter();

describe("HCaptchaVerifierWithLoggerAdapter", () => {
  test("verify - success", async () => {
    using innerVerify = spyOn(inner, "verify").mockResolvedValue({ success: true });
    const Logger = new LoggerCollectingAdapter();
    const adapter = new HCaptchaVerifierWithLoggerAdapter({ Logger, Clock, inner });

    const result = await CorrelationStorage.run(mocks.correlationId, async () =>
      adapter.verify(secret, token),
    );

    expect(result).toEqual({ success: true });
    expect(innerVerify).toHaveBeenCalledWith(secret, token);
    expect(Logger.entries).toEqual([]);
  });

  test("verify - rejected token", async () => {
    using _ = spyOn(inner, "verify").mockResolvedValue({
      success: false,
      "error-codes": ["invalid-input-response"],
    });
    const Logger = new LoggerCollectingAdapter();
    const adapter = new HCaptchaVerifierWithLoggerAdapter({ Logger, Clock, inner });

    const result = await CorrelationStorage.run(mocks.correlationId, async () =>
      adapter.verify(secret, token),
    );

    expect(result).toEqual({ success: false, "error-codes": ["invalid-input-response"] });
    expect(Logger.entries).toEqual([]);
  });

  test.each([
    "missing-input-secret",
    "invalid-input-secret",
    "sitekey-secret-mismatch",
    "not-using-dummy-passcode",
  ])("verify - misconfigured - %s", async (code) => {
    using _ = spyOn(inner, "verify").mockResolvedValue({
      success: false,
      "error-codes": ["invalid-input-response", code],
    });
    const Logger = new LoggerCollectingAdapter();
    const adapter = new HCaptchaVerifierWithLoggerAdapter({ Logger, Clock, inner });

    const result = await CorrelationStorage.run(mocks.correlationId, async () =>
      adapter.verify(secret, token),
    );

    expect(result).toEqual({ success: false, "error-codes": ["invalid-input-response", code] });
    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message: "HCaptcha verifier misconfigured",
        correlationId: mocks.correlationId,
        operation: "hcaptcha_verifier",
        metadata: { codes: [code], duration: expect.any(tools.Duration) },
      },
    ]);
  });

  test("verify - failure", async () => {
    using _ = spyOn(inner, "verify").mockImplementation(mocks.throwIntentionalErrorAsync);
    const Logger = new LoggerCollectingAdapter();
    const adapter = new HCaptchaVerifierWithLoggerAdapter({ Logger, Clock, inner });

    await expect(async () =>
      CorrelationStorage.run(mocks.correlationId, async () => adapter.verify(secret, token)),
    ).toThrow(mocks.IntentionalError);
    expect(Logger.entries).toEqual([
      {
        component: "infra",
        message: "HCaptcha verifier error",
        correlationId: mocks.correlationId,
        operation: "hcaptcha_verifier",
        error: new Error(mocks.IntentionalError),
        metadata: { duration: expect.any(tools.Duration) },
      },
    ]);
  });
});
