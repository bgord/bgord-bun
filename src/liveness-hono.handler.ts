import type { Handler } from "hono";
import type { HandlerHonoPort } from "./handler-hono.port";
import { LivenessHandler } from "./liveness.handler";

export class LivenessHonoHandler implements HandlerHonoPort {
  private readonly handler = new LivenessHandler();

  handle(): [Handler] {
    return [
      async () => {
        const { headers, ...body } = this.handler.execute();

        return Response.json(body, { status: 200, headers });
      },
    ];
  }
}
