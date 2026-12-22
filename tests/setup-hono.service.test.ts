import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { Hono } from "hono";
import { BuildInfo } from "../src/build-info.vo";
import { CacheRepositoryInMemoryAdapter } from "../src/cache-repository-in-memory.adapter";
import { CacheResolverReadThroughStrategy } from "../src/cache-resolver-read-through.strategy";
import { ClockSystemAdapter } from "../src/clock-system.adapter";
import type { CorrelationVariables } from "../src/correlation-hono.middleware";
import { CorrelationStorage } from "../src/correlation-storage.service";
import { HashContentSha256Strategy } from "../src/hash-content-sha256.strategy";
import { UNINFORMATIVE_HEADERS } from "../src/http-logger.middleware";
import { IdProviderDeterministicAdapter } from "../src/id-provider-deterministic.adapter";
import { InFlightRequestsTracker } from "../src/in-flight-requests-tracker.service";
import { LanguageDetectorHeaderStrategy } from "../src/language-detector-header.strategy";
import type { LanguageDetectorVariables } from "../src/language-detector-hono.middleware";
import { LoggerNoopAdapter } from "../src/logger-noop.adapter";
import { ReactiveConfigNoopAdapter } from "../src/reactive-config-noop.adapter";
import { ReactiveConfigWithLoggerAdapter } from "../src/reactive-config-with-logger.adapter";
import { SetupHono } from "../src/setup-hono.service";
import { Maintenance } from "../src/shield-maintenance.strategy";
import type { TimeZoneOffsetVariables } from "../src/time-zone-offset-hono.middleware";
import { TimeZoneOffsetMiddleware } from "../src/time-zone-offset.middleware";
import * as mocks from "./mocks";

type Config = { Variables: TimeZoneOffsetVariables & CorrelationVariables & LanguageDetectorVariables };

const I18n = { languages: mocks.languages, strategies: [new LanguageDetectorHeaderStrategy()] };

const APP_ORIGIN = "http://localhost:3000";
const EVIL_ORIGIN = "https://evil.example";
const csrf = { origin: [] };

const Logger = new LoggerNoopAdapter();
const Clock = new ClockSystemAdapter();
const CacheRepository = new CacheRepositoryInMemoryAdapter(
  { type: "infinite" },
  { Clock: new ClockSystemAdapter() },
);
const CacheResolver = new CacheResolverReadThroughStrategy({ CacheRepository });
const HashContent = new HashContentSha256Strategy();
const BuildInfoConfig = new ReactiveConfigNoopAdapter(BuildInfo, mocks.buildInfo);

const deps = { Logger, Clock, CacheResolver, HashContent, BuildInfoConfig };

describe("SetupHono", () => {
  test("maintenance", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(
        ...SetupHono.essentials(
          {
            csrf,
            I18n,
            maintenanceMode: {
              MaintenanceConfig: new ReactiveConfigNoopAdapter(Maintenance, {
                enabled: tools.FeatureFlagEnum.yes,
              }),
            },
          },
          { ...deps, IdProvider },
        ),
      )
      .get("/ping", () => new Response("OK"));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(await response.json()).toEqual({ reason: "maintenance" });
    expect(response.headers.toJSON()).toEqual({
      "content-type": "application/json;charset=utf-8",
      "correlation-id": mocks.correlationId,
      "retry-after": tools.Duration.Hours(1).seconds.toString(),
    });
  });

  test("maintenance - with logger", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(
        ...SetupHono.essentials(
          {
            csrf,
            I18n,
            maintenanceMode: {
              MaintenanceConfig: new ReactiveConfigWithLoggerAdapter({
                inner: new ReactiveConfigNoopAdapter(Maintenance, { enabled: tools.FeatureFlagEnum.yes }),
                Logger,
                Clock,
              }),
            },
          },
          { ...deps, IdProvider },
        ),
      )
      .get("/ping", () => new Response("OK"));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(response.status).toEqual(503);
    expect(await response.json()).toEqual({ reason: "maintenance" });
  });

  test("in flight requests", async () => {
    InFlightRequestsTracker._resetForTest();
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", () => Response.json({ inFlight: InFlightRequestsTracker.get() }));

    const response = await app.request("/ping", {}, mocks.connInfo);

    expect(await response.json()).toEqual({ inFlight: 1 });
    expect(InFlightRequestsTracker.get()).toEqual(tools.Int.of(0));
  });

  test("trailing slash trim", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/data", () => new Response("ok"));

    const response = await app.request("/data/", {}, mocks.connInfo);

    expect(response.status).toEqual(308);
    expect(response.headers.get("location")).toEqual("/data");
  });

  test("correlation - forwarding", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", (c) => Response.json({ correlationId: c.get("correlationId") }));

    const response = await app.request(
      "/ping",
      { method: "GET", headers: new Headers({ "correlation-id": mocks.correlationId }) },
      mocks.connInfo,
    );

    expect(response.headers.get("correlation-id")).toEqual(mocks.correlationId);
  });

  test("correlation - generation", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", (c) => Response.json({ correlationId: c.get("correlationId") }));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(response.headers.get("correlation-id")).toEqual(mocks.correlationId);
  });

  test("api-version", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", (c) => Response.json({ correlationId: c.get("correlationId") }));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(response.headers.get("api-version")).toEqual(mocks.version);
  });

  test("csrf", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf: { origin: [APP_ORIGIN] }, I18n }, { ...deps, IdProvider }))
      .post("/action", () => new Response("ok"));

    const response = await app.request("/action", { method: "POST", headers: { Origin: EVIL_ORIGIN } });

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual("shield.csrf.rejected");
  });

  test("secure headers", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", (c) =>
        Response.json({
          correlationId: c.get("correlationId"),
          timeZoneOffset: c.get("timeZoneOffset"),
          language: c.get("language"),
        }),
      );

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(await response.json()).toEqual({
      correlationId: mocks.correlationId,
      timeZoneOffset: 0,
      language: I18n.languages.fallback,
    });
    expect(response.headers.toJSON()).toEqual({
      "content-type": "application/json;charset=utf-8",
      "server-timing": expect.any(String),
      "referrer-policy": "no-referrer",
      "strict-transport-security": "max-age=15552000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-xss-protection": "0",
      "api-version": mocks.version,
      vary: "Origin",
      "correlation-id": mocks.correlationId,
      "x-download-options": "noopen",
    });
  });

  test("cors - server-to-server allowed", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/cors", () => new Response("ok"));

    const response = await app.request("/cors", {}, mocks.connInfo);

    expect(response.status).toEqual(200);
    expect(response.headers.get("access-control-allow-origin")).toEqual(null);
  });

  test("cors - same-origin fetch allowed", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/cors", () => new Response("ok"));

    const response = await app.request("/cors", { headers: { Origin: "http://localhost" } }, mocks.connInfo);

    expect(response.status).toEqual(200);
    expect(response.headers.get("access-control-allow-origin")).toEqual("http://localhost");
  });

  test("cors - cross-origin fetch blocked", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/cors", () => new Response("ok"));

    const response = await app.request(
      "/cors",
      { headers: { Origin: "https://evil.example" } },
      mocks.connInfo,
    );

    expect(response.status).toEqual(200);
    expect(response.headers.get("access-control-allow-origin")).toEqual(null);
  });

  test("cors - cross-origin preflight blocked", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .options("/cors", () => new Response("ok"));

    const response = await app.request("/cors", {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" },
    });

    expect(response.headers.get("access-control-allow-origin")).toEqual(null);
  });

  test("cors - overrides", async () => {
    const origin = "https://some.example";

    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono()
      .use(...SetupHono.essentials({ csrf, I18n, cors: { origin } }, { ...deps, IdProvider }))
      .get("/cors", () => new Response("ok"));

    const response = await app.request("/cors", { headers: { Origin: origin } }, mocks.connInfo);

    expect(response.status).toEqual(200);
    expect(response.headers.get("access-control-allow-origin")).toEqual(origin);
  });

  test("languageDetector - default", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/lang", (c) => new Response(c.get("language")));

    const response = await app.request(
      "/lang",
      { headers: { "Accept-Language": "pl-PL,pl;q=0.9" } },
      mocks.connInfo,
    );

    expect(await response.text()).toEqual(I18n.languages.supported.pl);
  });

  test("languageDetector - en", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/lang", (c) => new Response(c.get("language")));

    const response = await app.request(
      "/lang",
      { headers: { "Accept-Language": "en-EN,en;q=0.9" } },
      mocks.connInfo,
    );

    expect(await response.text()).toEqual(I18n.languages.supported.en);
  });

  test("languageDetector - fallback", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/lang", (c) => new Response(c.get("language")));

    const response = await app.request(
      "/lang",
      { headers: { "Accept-Language": "de-DE,de;q=0.9" } },
      mocks.connInfo,
    );
    const language = await response.text();

    expect(language).toEqual(I18n.languages.fallback);
  });

  test("time zone offset", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", (c) => Response.json({ timeZoneOffset: c.get("timeZoneOffset") }));

    const response = await app.request(
      "/ping",
      {
        method: "GET",
        headers: new Headers({ [TimeZoneOffsetMiddleware.TIME_ZONE_OFFSET_HEADER_NAME]: "120" }),
      },
      mocks.connInfo,
    );

    expect(await response.json()).toEqual({ timeZoneOffset: tools.Duration.Hours(2).ms });
  });

  test("http logger", async () => {
    using loggerHttp = spyOn(Logger, "http");

    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", () => Response.json({ message: "OK" }));

    const headers = UNINFORMATIVE_HEADERS.reduce((result, header) => ({ ...result, [header]: "abc" }), {});

    const result = await app.request(
      "/ping?page=1",
      { method: "GET", headers: { keep: "abc", ...headers } },
      mocks.connInfo,
    );

    expect(result.status).toEqual(200);
    expect(loggerHttp).toHaveBeenCalledTimes(2);
    expect(loggerHttp).toHaveBeenNthCalledWith(1, {
      component: "http",
      operation: "http_request_before",
      correlationId: mocks.correlationId,
      message: "request",
      method: "GET",
      url: "http://localhost/ping?page=1",
      client: { ip: mocks.ip, ua: "abc" },
      metadata: { headers: { keep: "abc" }, body: {}, params: {}, query: { page: "1" } },
    });
    expect(loggerHttp).toHaveBeenNthCalledWith(2, {
      component: "http",
      operation: "http_request_after",
      correlationId: mocks.correlationId,
      message: "response",
      method: "GET",
      url: "http://localhost/ping?page=1",
      status: 200,
      ms: expect.any(Number),
      client: { ip: mocks.ip, ua: "abc" },
      metadata: { response: { message: "OK" } },
    });
  });

  test("timing", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", () => Response.json({}));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(response.headers.get("server-timing")).toEqual(expect.any(String));
  });

  test("correlation storage - seeding", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", () => new Response(CorrelationStorage.get()));

    const response = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(await response.text()).toEqual(mocks.correlationId);
    expect(response.status).toEqual(200);
  });

  test("correlation storage - cleanup", async () => {
    const IdProvider = new IdProviderDeterministicAdapter(tools.repeat(mocks.correlationId, 1));
    const app = new Hono<Config>()
      .use(...SetupHono.essentials({ csrf, I18n }, { ...deps, IdProvider }))
      .get("/ping", () => Response.json({}));

    await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(() => CorrelationStorage.get()).toThrow("correlation.storage.missing");
  });
});
