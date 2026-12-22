import { describe, expect, test } from "bun:test";
import { RedactorUrlQuery } from "../src/redactor-url-query.strategy";

const redactor = new RedactorUrlQuery(["code", "token"]);

describe("RedactorUrlQuery", () => {
  test("redact", () => {
    const input = { url: "https://example.com/callback?code=oauth-code&token=secret&page=2" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback?code=***&token=***&page=2" });
  });

  test("redact - case insensitive key", () => {
    const input = { url: "https://example.com/callback?Code=oauth-code" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback?Code=***" });
  });

  test("redact - repeated key", () => {
    const input = { url: "https://example.com/callback?code=first&code=second" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback?code=***&code=***" });
  });

  test("redact - no query", () => {
    const input = { url: "https://example.com/callback" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback" });
  });

  test("redact - empty query", () => {
    const input = { url: "https://example.com/callback?" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback?" });
  });

  test("redact - repeated separator", () => {
    const input = { url: "/callback??code=oauth-code" };

    expect(redactor.redact(input)).toEqual({ url: "/callback?code=***" });
  });

  test("redact - separator inside a value", () => {
    const input = { url: "/callback?redirect=/login?step=1&code=oauth-code&page=2" };

    expect(redactor.redact(input)).toEqual({
      url: "/callback?redirect=%2Flogin%3Fstep%3D1&code=***&page=2",
    });
  });

  test("redact - url inside a value", () => {
    const input = { url: "/callback?next=https%3A%2F%2Fexample.com%2Freset%3Ftoken%3Dsecret" };

    expect(redactor.redact(input)).toEqual({
      url: "/callback?next=https%3A%2F%2Fexample.com%2Freset%3Ftoken%3D***",
    });
  });

  test("redact - relative url", () => {
    const input = { url: "/callback?code=oauth-code" };

    expect(redactor.redact(input)).toEqual({ url: "/callback?code=***" });
  });

  test("redact - other fields untouched", () => {
    const input = {
      url: "https://example.com/callback?code=oauth-code",
      referrer: "https://example.com/login?code=oauth-code",
      status: 200,
    };

    expect(redactor.redact(input)).toEqual({
      url: "https://example.com/callback?code=***",
      referrer: "https://example.com/login?code=oauth-code",
      status: 200,
    });
  });

  test("redact - nested url", () => {
    const input = { metadata: { url: "https://example.com/callback?code=oauth-code&page=2", status: 400 } };

    expect(redactor.redact(input)).toEqual({
      metadata: { url: "https://example.com/callback?code=***&page=2", status: 400 },
    });
  });

  test("redact - no url", () => {
    const input = { method: "GET" };

    expect(redactor.redact(input)).toEqual({ method: "GET" });
  });

  test("redact - url not a string", () => {
    const input = { url: 123 };

    expect(redactor.redact(input)).toEqual({ url: 123 });
  });

  test("redact - not a plain object", () => {
    expect(redactor.redact("https://example.com/callback?code=oauth-code")).toEqual(
      "https://example.com/callback?code=oauth-code",
    );
    expect(redactor.redact(null)).toEqual(null);
  });

  test("default keys", () => {
    const redactor = new RedactorUrlQuery();
    const input = { url: "https://example.com/callback?secret=a&otp=b&password=c&page=2" };

    expect(redactor.redact(input)).toEqual({
      url: "https://example.com/callback?secret=***&otp=***&password=***&page=2",
    });
  });

  test("default keys - snake_case variants", () => {
    const redactor = new RedactorUrlQuery();
    const input = { url: "https://example.com/callback?access_token=a&api_key=b&client_secret=c&ok=1" };

    expect(redactor.redact(input)).toEqual({
      url: "https://example.com/callback?access_token=***&api_key=***&client_secret=***&ok=1",
    });
  });

  test("default keys - empty override", () => {
    const redactor = new RedactorUrlQuery([]);
    const input = { url: "https://example.com/callback?code=oauth-code" };

    expect(redactor.redact(input)).toEqual({ url: "https://example.com/callback?code=***" });
  });
});
