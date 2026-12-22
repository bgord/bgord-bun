import { describe, expect, test } from "bun:test";
import * as v from "valibot";
import { SecurityRuleBaitRoutesStrategy } from "../src/security-rule-bait-routes.strategy";
import { SecurityRuleName } from "../src/security-rule-name.vo";
import { RequestContextBuilder } from "./request-context-builder";

const forbidden = "/.env";
const allowed = "/about";
const rule = new SecurityRuleBaitRoutesStrategy([forbidden]);

describe("SecurityRuleBaitRoutesStrategy", () => {
  test("isViolated - true", async () => {
    const context = new RequestContextBuilder().withPath(forbidden).build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("isViolated - false", async () => {
    const context = new RequestContextBuilder().withPath(allowed).build();

    expect(await rule.isViolated(context)).toEqual(false);
  });

  test("isViolated - true - trailing slash", async () => {
    const context = new RequestContextBuilder().withPath(`${forbidden}/`).build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("isViolated - true - repeated trailing slashes", async () => {
    const context = new RequestContextBuilder().withPath(`${forbidden}///`).build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("isViolated - true - uppercase", async () => {
    const context = new RequestContextBuilder().withPath("/.ENV").build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("isViolated - true - uppercase route", async () => {
    const rule = new SecurityRuleBaitRoutesStrategy(["/WP-Admin"]);
    const context = new RequestContextBuilder().withPath("/wp-admin").build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("isViolated - true - route with a trailing slash", async () => {
    const rule = new SecurityRuleBaitRoutesStrategy(["/wp-admin/"]);
    const context = new RequestContextBuilder().withPath("/wp-admin").build();

    expect(await rule.isViolated(context)).toEqual(true);
  });

  test("name", () => {
    expect(rule.name).toEqual(v.parse(SecurityRuleName, "bait_routes"));
  });
});
