import type { MiddlewareHandler } from "hono";
import type { AbAssignmentStrategy } from "./ab-assignment.strategy";
import type { AbVariant } from "./ab-variant.vo";
import { AbMiddleware } from "./ab.middleware";
import type { MiddlewareHonoPort } from "./middleware-hono.port";
import { RequestContextHonoAdapter } from "./request-context-hono.adapter";

export type AbVariables = { abVariant: AbVariant | undefined };

export class AbHonoMiddleware implements MiddlewareHonoPort {
  private readonly middleware: AbMiddleware;

  constructor(strategy: AbAssignmentStrategy) {
    this.middleware = new AbMiddleware(strategy);
  }

  handle(): MiddlewareHandler<{ Variables: AbVariables }> {
    return async (c, next) => {
      const context = new RequestContextHonoAdapter(c);

      try {
        const variant = await this.middleware.evaluate(context);
        c.set("abVariant", variant);
      } catch {}

      return next();
    };
  }
}
