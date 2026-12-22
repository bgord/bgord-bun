import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import { HCaptchaSecretKey } from "./hcaptcha-secret-key.vo";
import type { MiddlewareHonoPort } from "./middleware-hono.port";
import type { HasRequestForm, HasRequestJson } from "./request-context.port";
import {
  type ShieldHcaptchaDependencies,
  ShieldHcaptchaStrategy,
  ShieldHcaptchaStrategyField,
} from "./shield-hcaptcha.strategy";

export const ShieldHcaptchaLocalStrategyError = { Rejected: "shield.hcaptcha.local.rejected" };

export class ShieldHcaptchaLocalHonoStrategy implements MiddlewareHonoPort {
  private readonly strategy: ShieldHcaptchaStrategy;

  private static readonly SECRET_KEY_LOCAL = v.parse(
    HCaptchaSecretKey,
    "0x0000000000000000000000000000000000000000",
  );

  private static readonly TOKEN_LOCAL = "10000000-aaaa-bbbb-cccc-000000000001";

  private static readonly HOSTNAME_LOCAL = "local-pass";

  constructor(deps: ShieldHcaptchaDependencies) {
    this.strategy = new ShieldHcaptchaStrategy(
      {
        secretKey: ShieldHcaptchaLocalHonoStrategy.SECRET_KEY_LOCAL,
        hostname: ShieldHcaptchaLocalHonoStrategy.HOSTNAME_LOCAL,
      },
      deps,
    );
  }

  handle(): MiddlewareHandler {
    return async (_c, next) => {
      const form = new FormData();
      form.set(ShieldHcaptchaStrategyField, ShieldHcaptchaLocalHonoStrategy.TOKEN_LOCAL);
      const context: HasRequestForm & HasRequestJson = {
        request: { form: async () => form, json: async () => ({}) },
      };

      if (await this.strategy.evaluate(context)) return next();
      throw new HTTPException(403, { message: ShieldHcaptchaLocalStrategyError.Rejected });
    };
  }
}
