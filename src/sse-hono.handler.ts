import type * as tools from "@bgord/tools";
import type { Handler } from "hono";
import { streamSSE } from "hono/streaming";
import type { HandlerHonoPort } from "./handler-hono.port";
import type { Message } from "./message.types";
import { RequestContextHonoAdapter } from "./request-context-hono.adapter";
import type { SseRegistryPort, SseSenderType } from "./sse-registry.port";
import type { SubjectRequestResolver } from "./subject-request-resolver.vo";

export type SseHonoHandlerConfig = { keepalive: tools.Duration };

type Dependencies<Messages extends Message> = {
  registry: SseRegistryPort<Messages>;
  resolver: SubjectRequestResolver;
};

export class SseHonoHandler<Messages extends Message> implements HandlerHonoPort {
  constructor(
    private readonly config: SseHonoHandlerConfig,
    private readonly deps: Dependencies<Messages>,
  ) {}

  handle(): [Handler] {
    return [
      async (c) => {
        const subject = await this.deps.resolver.resolve(new RequestContextHonoAdapter(c));
        const identity = subject.hex.get();

        return streamSSE(c, async (stream) => {
          const send: SseSenderType<Messages> = async (message) =>
            stream.writeSSE({ event: message.name, data: JSON.stringify(message) });

          if (!this.deps.registry.register(identity, send)) return;

          stream.onAbort(() => this.deps.registry.unregister(identity, send));

          while (!stream.aborted) {
            await stream.sleep(this.config.keepalive.ms);
            await stream.writeSSE({ event: "ping", data: JSON.stringify({ keepalive: true }) });
          }
        });
      },
    ];
  }
}
