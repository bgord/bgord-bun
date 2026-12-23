import type * as tools from "@bgord/tools";
import {
  WebPageFetcherError,
  type WebPageFetcherOptions,
  type WebPageFetcherPort,
} from "./web-page-fetcher.port";
import { WebPageResponse } from "./web-page-response.service";

export type WebPageFetcherWithSizeLimitAdapterDependencies = { inner: WebPageFetcherPort };
export type WebPageFetcherWithSizeLimitAdapterConfig = { max: tools.Size };

export class WebPageFetcherWithSizeLimitAdapter implements WebPageFetcherPort {
  constructor(
    private readonly config: WebPageFetcherWithSizeLimitAdapterConfig,
    private readonly deps: WebPageFetcherWithSizeLimitAdapterDependencies,
  ) {}

  async fetch(url: string, options?: WebPageFetcherOptions): Promise<Response> {
    const response = await this.deps.inner.fetch(url, options);

    const contentLength = Number(response.headers.get("content-length"));
    const max = this.config.max.toBytes();

    if (contentLength > max) {
      await response.body?.cancel();
      throw new Error(WebPageFetcherError.TooLarge);
    }
    if (!response.body) return response;

    let total = 0;

    const body = response.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          total += chunk.byteLength;

          if (total > max) throw new Error(WebPageFetcherError.TooLarge);

          controller.enqueue(chunk);
        },
      }),
    );

    return WebPageResponse.from(response, body);
  }
}
