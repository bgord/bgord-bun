import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import * as v from "valibot";
import { ClientIp } from "../src/client-ip.vo";
import { ErrorClassifierHttpExceptionHonoStrategy } from "../src/error-classifier-http-exception-hono.strategy";
import { ErrorHonoHandler } from "../src/error-hono.handler";
import { HttpExceptionErrors } from "../src/http-exception-errors";
import { LoggerNoopAdapter } from "../src/logger-noop.adapter";
import { ShieldIpBlacklistHonoStrategy } from "../src/shield-ip-blacklist-hono.strategy";
import * as mocks from "./mocks";
import * as testcases from "./testcases";

const onError = new ErrorHonoHandler([new ErrorClassifierHttpExceptionHonoStrategy([HttpExceptionErrors])], {
  Logger: new LoggerNoopAdapter(),
}).handle();

const shield = new ShieldIpBlacklistHonoStrategy({ blacklist: [v.parse(ClientIp, mocks.ip)] });

const app = new Hono()
  .use(shield.handle())
  .get("/ping", () => new Response("OK"))
  .onError(onError);

describe("ShieldIpBlacklistHonoStrategy", () => {
  test("happy path", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.anotherConnInfo);

    expect(result.status).toEqual(200);
  });

  test("denied - ip in blacklist", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfo);

    await testcases.assertErrorResponse(result, 403, "shield.ip.blacklist.rejected");
  });

  test("allowed - no ip", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfoMissing);

    expect(result.status).toEqual(200);
  });

  test("allowed - invalid ip", async () => {
    const result = await app.request("/ping", { method: "GET" }, mocks.connInfoInvalid);

    expect(result.status).toEqual(200);
  });

  test("denied - spoofed proxy headers", async () => {
    const result = await app.request(
      "/ping",
      {
        method: "GET",
        headers: new Headers({ "x-real-ip": mocks.anotherIp, "x-forwarded-for": mocks.anotherIp }),
      },
      mocks.connInfo,
    );

    await testcases.assertErrorResponse(result, 403, "shield.ip.blacklist.rejected");
  });
});
