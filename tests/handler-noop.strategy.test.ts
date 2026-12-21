import { describe, expect, test } from "bun:test";
import { HandlerNoopStrategy } from "../src/handler-noop.strategy";
import * as mocks from "./mocks";

const handler = new HandlerNoopStrategy();

describe("HandlerNoopStrategy", () => {
  test("happy path", async () => {
    const fn = async (_: mocks.MessageType) => {};

    await expect(async () => handler.handle(fn)(mocks.message)).not.toThrow();
  });

  test("failure", async () => {
    await expect(async () => handler.handle(mocks.throwIntentionalErrorAsync)(mocks.message)).not.toThrow();
  });
});
