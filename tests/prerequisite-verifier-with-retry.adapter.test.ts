import { describe, expect, jest, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import { PrerequisiteVerifierWithRetryAdapter } from "../src/prerequisite-verifier-with-retry.adapter";
import { PrerequisiteVerification } from "../src/prerequisite-verifier.port";
import { RetryBackoffExponentialStrategy } from "../src/retry-backoff-exponential.strategy";
import { RetryBackoffNoopStrategy } from "../src/retry-backoff-noop.strategy";
import { SleeperNoopAdapter } from "../src/sleeper-noop.adapter";
import * as mocks from "./mocks";

const max = tools.Int.positive(3);
const backoff = new RetryBackoffNoopStrategy();
const base = tools.Duration.MIN;
const exponential = new RetryBackoffExponentialStrategy(base);
const retry = { max, backoff };

const pass = new mocks.PrerequisiteVerifierPass();
const fail = new mocks.PrerequisiteVerifierFail();
const failThenPass = new mocks.PrerequisiteVerifierFailThenPass();

const Sleeper = new SleeperNoopAdapter();

describe("PrerequisiteVerifierWithRetryAdapter", () => {
  test("success", async () => {
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter({ inner: pass, retry }, { Sleeper });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
  });

  test("failure", async () => {
    using sleeperWait = spyOn(Sleeper, "wait");
    using failVerify = spyOn(fail, "verify");
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter({ inner: fail, retry }, { Sleeper });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure(mocks.IntentionalError));
    expect(failVerify).toHaveBeenCalledTimes(3);
    expect(sleeperWait).toHaveBeenCalledTimes(2);
  });

  test("failure - preserves error", async () => {
    const result = PrerequisiteVerification.failure(new Error(mocks.IntentionalError));
    using _ = spyOn(fail, "verify").mockResolvedValue(result);
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter({ inner: fail, retry }, { Sleeper });

    expect(await prerequisite.verify()).toEqual(result);
  });

  test("failure - when", async () => {
    const result = PrerequisiteVerification.failure(new Error(mocks.IntentionalError));
    const when = jest.fn(() => false);
    using failVerify = spyOn(fail, "verify").mockResolvedValue(result);
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter(
      { inner: fail, retry: { ...retry, when } },
      { Sleeper },
    );

    expect(await prerequisite.verify()).toEqual(result);
    expect(when).toHaveBeenCalledWith(result.error);
    expect(failVerify).toHaveBeenCalledTimes(1);
  });

  test("failure then success", async () => {
    using sleeperWait = spyOn(Sleeper, "wait");
    using failThenPassVerify = spyOn(failThenPass, "verify");
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter(
      { inner: failThenPass, retry },
      { Sleeper },
    );

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
    expect(failThenPassVerify).toHaveBeenCalledTimes(3);
    expect(sleeperWait).toHaveBeenCalledTimes(2);
  });

  test("exponential backoff", async () => {
    using sleeperWait = spyOn(Sleeper, "wait");
    const fail = new mocks.PrerequisiteVerifierFail();
    using failVerify = spyOn(fail, "verify");
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter(
      { inner: fail, retry: { max: tools.Int.positive(5), backoff: exponential } },
      { Sleeper },
    );

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure(mocks.IntentionalError));
    expect(failVerify).toHaveBeenCalledTimes(5);
    expect(sleeperWait).toHaveBeenNthCalledWith(1, base.times(v.parse(tools.MultiplicationFactor, 1)));
    expect(sleeperWait).toHaveBeenNthCalledWith(2, base.times(v.parse(tools.MultiplicationFactor, 2)));
    expect(sleeperWait).toHaveBeenNthCalledWith(3, base.times(v.parse(tools.MultiplicationFactor, 4)));
    expect(sleeperWait).toHaveBeenNthCalledWith(4, base.times(v.parse(tools.MultiplicationFactor, 8)));
  });

  test("preserves kind", () => {
    const prerequisite = new PrerequisiteVerifierWithRetryAdapter({ inner: pass, retry }, { Sleeper });

    expect(prerequisite.kind).toEqual(pass.kind);
  });
});
