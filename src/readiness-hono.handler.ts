import type { Handler } from "hono";
import type { HandlerHonoPort } from "./handler-hono.port";
import { type ReadinessConfig, ReadinessHandler } from "./readiness.handler";

export class ReadinessHonoHandler implements HandlerHonoPort {
  private readonly handler: ReadinessHandler;

  constructor(config: ReadinessConfig) {
    this.handler = new ReadinessHandler(config);
  }

  handle(): [Handler] {
    return [
      async () => {
        const result = await this.handler.check();

        return Response.json(result.details, { status: result.code, headers: result.headers });
      },
    ];
  }
}
