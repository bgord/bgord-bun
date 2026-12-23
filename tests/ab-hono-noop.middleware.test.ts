import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { AbHonoNoopMiddleware } from "../src/ab-hono-noop.middleware";
import type { AbVariables } from "../src/ab-hono.middleware";
import * as mocks from "./mocks";

type Config = { Variables: AbVariables };

const app = new Hono<Config>()
  .use(new AbHonoNoopMiddleware(mocks.controlVariant).handle())
  .get("/test", (c) => new Response(c.get("abVariant")?.config.name ?? "unknown"));

describe("AbHonoNoopMiddleware", () => {
  test("happy path", async () => {
    const response = await app.request("/test");

    expect(await response.text()).toEqual("control");
  });
});
