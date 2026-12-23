import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import * as v from "valibot";
import { ClientIp } from "../src/client-ip.vo";
import { ErrorClassifierHttpExceptionHonoStrategy } from "../src/error-classifier-http-exception-hono.strategy";
import { ErrorHonoHandler } from "../src/error-hono.handler";
import { HttpExceptionErrors } from "../src/http-exception-errors";
import { LoggerNoopAdapter } from "../src/logger-noop.adapter";
import { ShieldIpWhitelistHonoStrategy } from "../src/shield-ip-whitelist-hono.strategy";
import * as mocks from "./mocks";
import * as testcases from "./testcases";

const onError = new ErrorHonoHandler([new ErrorClassifierHttpExceptionHonoStrategy([HttpExceptionErrors])], {
  Logger: new LoggerNoopAdapter(),
}).handle();

const shield = new ShieldIpWhitelistHonoStrategy({ whitelist: [v.parse(ClientIp, mocks.ip)] });

const app = new Hono()
  .use(shield.handle())
  .get("/ping", () => new Response("OK"))
  .onError(onError);

describe("ShieldIpWhitelistHonoStrategy", () => {
  test("happy path", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    expect(result.status).toEqual(200);
  });

  test("denied - ip not in whitelist", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.anotherConnInfo);

    await testcases.assertErrorResponse(result, 403, "shield.ip.whitelist.rejected");
  });

  test("denied - no ip", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfoMissing);

    await testcases.assertErrorResponse(result, 403, "shield.ip.whitelist.rejected");
  });

  test("denied - invalid ip", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfoInvalid);

    await testcases.assertErrorResponse(result, 403, "shield.ip.whitelist.rejected");
  });

  test("denied - spoofed proxy headers", async () => {
    const result = await app.request(
      "/ping",
      { method: "GET", headers: new Headers({ "x-real-ip": mocks.ip, "x-forwarded-for": mocks.ip }) },
      mocks.anotherConnInfo,
    );

    await testcases.assertErrorResponse(result, 403, "shield.ip.whitelist.rejected");
  });
});
