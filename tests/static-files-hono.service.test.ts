import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { CacheControlMustRevalidateStrategy } from "../src/cache-control-must-revalidate.strategy";
import { CacheControlNoopStrategy } from "../src/cache-control-noop.strategy";
import { StaticFilesHono } from "../src/static-files-hono.service";

const FIXTURES_ROOT = "tests/fixtures";
const CSS = "http://localhost/public/main.css";
const HTML = "http://localhost/public/login.html";

const routes = StaticFilesHono.handle("/public/*", new CacheControlNoopStrategy(), { root: FIXTURES_ROOT });

describe("StaticFilesHono", () => {
  test("static assets - transport and no csp", async () => {
    const response = await routes["/public/*"]?.(new Request(CSS));

    expect(response?.status).toEqual(200);
    expect(response?.headers.toJSON()).toEqual({
      "content-type": "text/css; charset=utf-8",
      "cross-origin-embedder-policy": "require-corp",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-resource-policy": "same-origin",
      etag: expect.any(String),
      "origin-agent-cluster": "?1",
      "referrer-policy": "no-referrer",
      "strict-transport-security": "max-age=15552000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-dns-prefetch-control": "off",
      "x-download-options": "noopen",
      "x-permitted-cross-domain-policies": "none",
    });
  });

  test("html - transport and csp", async () => {
    const response = await routes["/public/*"]?.(new Request(HTML));

    expect(response?.headers.toJSON()).toEqual({
      "content-security-policy":
        "default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; media-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'",
      "permissions-policy":
        "accelerometer=(), autoplay=(), camera=(), fullscreen=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
      "content-type": "text/html; charset=utf-8",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-resource-policy": "same-origin",
      etag: expect.any(String),
      "origin-agent-cluster": "?1",
      "referrer-policy": "no-referrer",
      "strict-transport-security": "max-age=15552000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-dns-prefetch-control": "off",
      "x-download-options": "noopen",
      "x-permitted-cross-domain-policies": "none",
    });
  });

  test("html - not modified", async () => {
    const etag = (await routes["/public/*"]?.(new Request(HTML)))?.headers.get("etag") ?? "";

    const response = await routes["/public/*"]?.(new Request(HTML, { headers: { "If-None-Match": etag } }));

    expect(response?.status).toEqual(304);
    expect(response?.headers.toJSON()).toEqual({ etag });
  });

  test("strategy - must-revalidate", async () => {
    const duration = tools.Duration.Minutes(5);

    const routes = StaticFilesHono.handle("/public/*", new CacheControlMustRevalidateStrategy(duration), {
      root: FIXTURES_ROOT,
    });

    const response = await routes["/public/*"]?.(new Request(CSS));

    expect(response?.headers.get("cache-control")).toEqual(
      `public, max-age=${duration.seconds}, must-revalidate`,
    );
  });

  test("missing files", async () => {
    const response = await routes["/public/*"]?.(new Request("http://localhost/public/does-not-exist.css"));

    expect(response?.status).toEqual(404);
  });

  test("precompressed assets", async () => {
    const response = await routes["/public/*"]?.(new Request(CSS, { headers: { "Accept-Encoding": "br" } }));

    expect(response?.status).toEqual(200);
    expect(response?.headers.get("content-encoding")).toEqual("br");
  });

  test("default root", async () => {
    const routes = StaticFilesHono.handle("/tests/fixtures/*", new CacheControlNoopStrategy());

    const response = await routes["/tests/fixtures/*"]?.(
      new Request("http://localhost/tests/fixtures/public/main.css"),
    );

    expect(response?.status).toEqual(200);
  });
});
