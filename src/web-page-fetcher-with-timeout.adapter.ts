import type * as tools from "@bgord/tools";
import type { TimeoutCancellableRunnerPort } from "./timeout-cancellable-runner.port";
import type { WebPageFetcherOptions, WebPageFetcherPort } from "./web-page-fetcher.port";
import { WebPageResponse } from "./web-page-response.service";

export type WebPageFetcherWithTimeoutAdapterDependencies = {
  TimeoutCancellableRunner: TimeoutCancellableRunnerPort;
  inner: WebPageFetcherPort;
};
export type WebPageFetcherWithTimeoutAdapterConfig = { timeout: tools.Duration };

export class WebPageFetcherWithTimeoutAdapter implements WebPageFetcherPort {
  constructor(
    private readonly config: WebPageFetcherWithTimeoutAdapterConfig,
    private readonly deps: WebPageFetcherWithTimeoutAdapterDependencies,
  ) {}

  async fetch(url: string, options?: WebPageFetcherOptions): Promise<Response> {
    return this.deps.TimeoutCancellableRunner.cancellable(async (signal) => {
      const response = await this.deps.inner.fetch(url, { ...options, signal });

      return WebPageResponse.from(response, await response.arrayBuffer());
    }, this.config.timeout);
  }
}
