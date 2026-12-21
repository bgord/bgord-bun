import type { Handler } from "hono";
import type { HandlerHonoPort } from "./handler-hono.port";
import {
  type HealthcheckConfig,
  type HealthcheckDependencies,
  HealthcheckHandler,
} from "./healthcheck.handler";

export class HealthcheckHonoHandler implements HandlerHonoPort {
  private readonly handler: HealthcheckHandler;

  constructor(config: HealthcheckConfig, deps: HealthcheckDependencies) {
    this.handler = new HealthcheckHandler(config, deps);
  }

  handle(): [Handler] {
    return [
      async () => {
        const { headers, ...healthcheck } = await this.handler.check();

        return Response.json(healthcheck, { status: healthcheck.code, headers });
      },
    ];
  }
}
