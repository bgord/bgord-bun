import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { RetryBackoffNoopStrategy } from "../src/retry-backoff-noop.strategy";
import { Retry } from "../src/retry.service";
import { SleeperNoopAdapter } from "../src/sleeper-noop.adapter";
import * as mocks from "./mocks";

const max = tools.Int.positive(3);
const backoff = new RetryBackoffNoopStrategy();
const Sleeper = new SleeperNoopAdapter();
const deps = { Sleeper };

const retry = new Retry(deps);

describe("Retry", () => {
  test("success", async () => {
    using action = spyOn({ run: async () => "ok" }, "run");

    const result = await retry.run(action, { max: tools.Int.positive(1), backoff });

    expect(result).toEqual("ok");
    expect(action).toHaveBeenCalledTimes(1);
  });

  test("retry then success", async () => {
    let calls = 0;
    using action = spyOn(
      {
        run: async () => {
          calls++;

          if (calls < 3) throw new Error(mocks.IntentionalError);
          return "ok";
        },
      },
      "run",
    );
    using sleeperWait = spyOn(Sleeper, "wait");

    const result = await retry.run(action, { max, backoff });

    expect(result).toEqual("ok");
    expect(action).toHaveBeenCalledTimes(3);
    expect(sleeperWait).toHaveBeenCalledTimes(2);
  });

  test("fail after max", async () => {
    using action = spyOn({ run: mocks.throwIntentionalErrorAsync }, "run");

    await expect(async () => retry.run(action, { max, backoff })).toThrow(mocks.IntentionalError);
    expect(action).toHaveBeenCalledTimes(3);
  });

  test("retryWhen true", async () => {
    using action = spyOn({ run: mocks.throwIntentionalErrorAsync }, "run");

    await expect(async () => retry.run(action, { max, backoff, when: () => true })).toThrow(
      mocks.IntentionalError,
    );
    expect(action).toHaveBeenCalledTimes(3);
  });

  test("retryWhen false", async () => {
    using action = spyOn({ run: mocks.throwIntentionalErrorAsync }, "run");

    await expect(async () =>
      retry.run(action, { max: tools.Int.positive(5), backoff: backoff, when: () => false }),
    ).toThrow(mocks.IntentionalError);
    expect(action).toHaveBeenCalledTimes(1);
  });
});
