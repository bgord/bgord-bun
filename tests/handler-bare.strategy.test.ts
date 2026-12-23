import { describe, expect, jest, test } from "bun:test";
import { HandlerBareStrategy } from "../src/handler-bare.strategy";
import * as mocks from "./mocks";

const handler = new HandlerBareStrategy();

describe("HandlerBareStrategy", () => {
  test("happy path", async () => {
    const fn = jest.fn();

    await handler.handle(fn)(mocks.message);

    expect(fn).toHaveBeenCalledWith(mocks.message);
  });

  test("failure", async () => {
    await expect(async () => handler.handle(mocks.throwIntentionalErrorAsync)(mocks.message)).toThrow(
      mocks.IntentionalError,
    );
  });
});
