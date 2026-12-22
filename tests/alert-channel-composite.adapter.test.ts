import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { AlertChannelCollectingAdapter } from "../src/alert-channel-collecting.adapter";
import { AlertChannelCompositeAdapter } from "../src/alert-channel-composite.adapter";
import { AlertChannelNoopAdapter } from "../src/alert-channel-noop.adapter";
import * as mocks from "./mocks";
import * as testcase from "./testcases";

const cases = testcase.alertChannel();

const noop = new AlertChannelNoopAdapter();

describe("AlertChannelCompositeAdapter", () => {
  test("min channels", () => {
    expect(() => new AlertChannelCompositeAdapter([])).toThrow("alert.channel.composite.channels.min");
  });

  test("max channels", () => {
    expect(() => new AlertChannelCompositeAdapter(tools.repeat(noop, 6))).toThrow(
      "alert.channel.composite.channels.max",
    );
  });

  test("enough channels", () => {
    expect(() => new AlertChannelCompositeAdapter(tools.repeat(noop, 5))).not.toThrow();
  });

  test(cases.send.name, async () => {
    const first = new AlertChannelCollectingAdapter();
    const second = new AlertChannelCollectingAdapter();

    await new AlertChannelCompositeAdapter([first, second]).send(cases.send.input);

    expect(first.alerts).toEqual(cases.send.output);
    expect(second.alerts).toEqual(cases.send.output);
  });

  test("send - one failure", async () => {
    const passing = new AlertChannelCollectingAdapter();
    const failing = new AlertChannelCollectingAdapter();
    using _ = spyOn(failing, "send").mockImplementation(mocks.throwIntentionalErrorAsync);

    await new AlertChannelCompositeAdapter([failing, passing]).send(cases.send.input);

    expect(passing.alerts).toEqual(cases.send.output);
  });

  test("send - all failures", async () => {
    const failing = new AlertChannelCollectingAdapter();
    using _ = spyOn(failing, "send").mockImplementation(mocks.throwIntentionalErrorAsync);

    await expect(async () =>
      new AlertChannelCompositeAdapter([failing, failing]).send(cases.send.input),
    ).toThrow("alert.channel.composite.all.failed");
  });

  test("send - all failures - multiple reasons", async () => {
    const failing = new AlertChannelCollectingAdapter();
    using _ = spyOn(failing, "send").mockImplementation(mocks.throwIntentionalErrorAsync);

    const error = await new AlertChannelCompositeAdapter([failing, failing])
      .send(cases.send.input)
      .catch((error: unknown) => error);

    expect((error as AggregateError).errors).toEqual([
      new Error(mocks.IntentionalError),
      new Error(mocks.IntentionalError),
    ]);
  });

  test(cases.verify.name, async () => {
    expect(await new AlertChannelCompositeAdapter([noop, noop]).verify()).toEqual(cases.verify.output);
  });

  test("verify - false", async () => {
    const failing = new AlertChannelNoopAdapter();
    using _ = spyOn(failing, "verify").mockResolvedValue(false);

    expect(await new AlertChannelCompositeAdapter([noop, failing]).verify()).toEqual(false);
  });

  test("verify - throws", async () => {
    const throwing = new AlertChannelNoopAdapter();
    using _ = spyOn(throwing, "verify").mockImplementation(mocks.throwIntentionalErrorAsync);

    expect(await new AlertChannelCompositeAdapter([noop, throwing]).verify()).toEqual(false);
  });
});
