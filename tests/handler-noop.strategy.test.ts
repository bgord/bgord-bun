import { describe, expect, jest, test } from "bun:test";
import { HandlerNoopStrategy } from "../src/handler-noop.strategy";
import * as mocks from "./mocks";

const handler = new HandlerNoopStrategy();

describe("HandlerNoopStrategy", () => {
  test("happy path", async () => {
    const fn = jest.fn();

    await handler.handle(fn)(mocks.message);

    expect(fn).not.toHaveBeenCalled();
  });

  test("failure", async () => {
    await expect(async () => handler.handle(mocks.throwIntentionalErrorAsync)(mocks.message)).not.toThrow();
  });
});
