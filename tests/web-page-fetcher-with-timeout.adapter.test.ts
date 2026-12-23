import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { TimeoutCancellableRunnerBare } from "../src/timeout-cancellable-runner-bare.adapter";
import { WebPageFetcherNoopAdapter } from "../src/web-page-fetcher-noop.adapter";
import { WebPageFetcherWithTimeoutAdapter } from "../src/web-page-fetcher-with-timeout.adapter";
import * as mocks from "./mocks";

const config = { timeout: tools.Duration.Ms(10) };
const json = { hello: "world" };

const TimeoutCancellableRunner = new TimeoutCancellableRunnerBare();

describe("WebPageFetcherWithTimeoutAdapter", () => {
  test("fetch", async () => {
    const adapter = new WebPageFetcherWithTimeoutAdapter(config, {
      TimeoutCancellableRunner,
      inner: new WebPageFetcherNoopAdapter(Response.json(json)),
    });
    const response = await adapter.fetch(mocks.hostname);

    expect(response.status).toEqual(200);
    expect(await response.json()).toEqual(json);
  });

  test("fetch - timeout", async () => {
    const adapter = new WebPageFetcherWithTimeoutAdapter(config, {
      TimeoutCancellableRunner,
      inner: new WebPageFetcherNoopAdapter(new Response(new ReadableStream())),
    });

    await expect(async () => adapter.fetch(mocks.hostname)).toThrow("timeout.cancellable.exceeded");
  });

  test("fetch - keeps the final url", async () => {
    const redirected = new Response("abc");
    using _ = spyOn(redirected, "url", "get").mockReturnValue("https://example.com/final");
    const inner = new WebPageFetcherNoopAdapter(redirected);
    const adapter = new WebPageFetcherWithTimeoutAdapter(config, { TimeoutCancellableRunner, inner });

    const response = await adapter.fetch(mocks.hostname);

    expect(response.url).toEqual("https://example.com/final");
  });

  test("fetch - headers", async () => {
    const inner = new WebPageFetcherNoopAdapter(new Response(null, { status: 304 }));
    const adapter = new WebPageFetcherWithTimeoutAdapter(config, { TimeoutCancellableRunner, inner });
    using fetch = spyOn(inner, "fetch");

    const response = await adapter.fetch(mocks.hostname, { headers: { "if-none-match": "etag" } });

    expect(response.status).toEqual(304);
    expect(fetch).toHaveBeenCalledWith(mocks.hostname, {
      headers: { "if-none-match": "etag" },
      signal: expect.any(AbortSignal),
    });
  });
});
