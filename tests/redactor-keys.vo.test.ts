import { describe, expect, test } from "bun:test";
import { RedactorKeys } from "../src/redactor-keys.vo";

describe("RedactorKeys", () => {
  test("has - true", () => {
    expect(new RedactorKeys(["token"]).has("token")).toEqual(true);
  });

  test("has - false", () => {
    expect(new RedactorKeys(["access_token"]).has("refresh_token")).toEqual(false);
  });

  test("has - candidate casing", () => {
    const keys = new RedactorKeys(["accesstoken"]);

    expect(keys.has("accessToken")).toEqual(true);
    expect(keys.has("access_token")).toEqual(true);
    expect(keys.has("access-token")).toEqual(true);
  });

  test("has - configured casing", () => {
    expect(new RedactorKeys(["accessToken"]).has("accesstoken")).toEqual(true);
    expect(new RedactorKeys(["access_token"]).has("accesstoken")).toEqual(true);
    expect(new RedactorKeys(["access-token"]).has("accesstoken")).toEqual(true);
  });

  test("has - default keys", () => {
    expect(new RedactorKeys().has("password")).toEqual(true);
  });

  test("has - default keys - empty override", () => {
    expect(new RedactorKeys([]).has("password")).toEqual(true);
  });

  test("has - custom keys replace default keys", () => {
    expect(new RedactorKeys(["token"]).has("password")).toEqual(false);
  });
});
