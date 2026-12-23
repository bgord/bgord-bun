import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { WebPageFetcherNoopAdapter } from "../src/web-page-fetcher-noop.adapter";
import { WebPageFetcherWithSizeLimitAdapter } from "../src/web-page-fetcher-with-size-limit.adapter";
import * as mocks from "./mocks";

const config = { max: tools.Size.fromBytes(4) };

describe("WebPageFetcherWithSizeLimitAdapter", () => {
  test("fetch", async () => {
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, {
      inner: new WebPageFetcherNoopAdapter(new Response("abcd", { headers: { "content-length": "4" } })),
    });

    const response = await adapter.fetch(mocks.hostname);

    expect(await response.text()).toEqual("abcd");
  });

  test("fetch - below the limit", async () => {
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, {
      inner: new WebPageFetcherNoopAdapter(new Response(new Blob(["abc"]).stream())),
    });

    const response = await adapter.fetch(mocks.hostname);

    expect(await response.text()).toEqual("abc");
  });

  test("fetch - content length", async () => {
    const response = Response.json("abcde", { headers: { "content-length": "5" } });
    using cancel = spyOn(response.body!, "cancel");
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, {
      inner: new WebPageFetcherNoopAdapter(response),
    });

    await expect(async () => adapter.fetch(mocks.hostname)).toThrow("web.page.fetcher.too.large");
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  test("fetch - body too large", async () => {
    const blob = new Response(new Blob(["abcde"]).stream());
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, {
      inner: new WebPageFetcherNoopAdapter(blob),
    });

    const response = await adapter.fetch(mocks.hostname);

    await expect(async () => response.text()).toThrow("web.page.fetcher.too.large");
  });

  test("fetch - body too large - multiple chunks", async () => {
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(3));
        controller.enqueue(new Uint8Array(3));
        controller.close();
      },
    });
    const inner = new WebPageFetcherNoopAdapter(new Response(body));
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, { inner });

    const response = await adapter.fetch(mocks.hostname);

    await expect(async () => response.text()).toThrow("web.page.fetcher.too.large");
  });

  test("fetch - keeps the final url", async () => {
    const redirected = new Response("abc");
    using _ = spyOn(redirected, "url", "get").mockReturnValue("https://example.com/final");
    const inner = new WebPageFetcherNoopAdapter(redirected);
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, { inner });

    const response = await adapter.fetch(mocks.hostname);

    expect(response.url).toEqual("https://example.com/final");
  });

  test("fetch - headers", async () => {
    const inner = new WebPageFetcherNoopAdapter(new Response(null, { status: 304 }));
    const adapter = new WebPageFetcherWithSizeLimitAdapter(config, { inner });
    using fetch = spyOn(inner, "fetch");

    const response = await adapter.fetch(mocks.hostname, { headers: { "if-none-match": "etag" } });

    expect(response.status).toEqual(304);
    expect(fetch).toHaveBeenCalledWith(mocks.hostname, { headers: { "if-none-match": "etag" } });
  });
});
