import type * as hono from "hono";
import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import type { AuthSessionReaderPort } from "./auth-session-reader.port";
import { RequestIdentityError } from "./request-context.port";
import { RequestContextHonoAdapter } from "./request-context-hono.adapter";
import { ShieldAuthStrategy } from "./shield-auth.strategy";

type Dependencies<User, Session> = { AuthSessionReader: AuthSessionReaderPort<User, Session> };

export class ShieldAuthHonoStrategy<User, Session> {
  private readonly strategy: ShieldAuthStrategy<User, Session>;

  constructor(deps: Dependencies<User, Session>) {
    this.strategy = new ShieldAuthStrategy(deps);
  }

  attach = defineMiddleware(async (c: hono.Context, next: hono.Next) => {
    const context = new RequestContextHonoAdapter(c);
    const auth = await this.strategy.attach(context);

    c.set("user", auth.user);
    c.set("session", auth.session);
    return next();
  });

  verify = defineMiddleware(async (c: hono.Context, next: hono.Next) => {
    const user = c.get("user");

    if (this.strategy.verify(user)) return next();
    throw new HTTPException(401, { message: RequestIdentityError.Rejected });
  });

  reverse = defineMiddleware(async (c: hono.Context, next: hono.Next) => {
    const user = c.get("user");

    if (this.strategy.reverse(user)) return next();
    throw new HTTPException(403, { message: RequestIdentityError.Rejected });
  });
}
