import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { LogLevelEnum } from "../src/logger.port";
import { WoodchopperDiagnosticsCollecting } from "../src/woodchopper-diagnostics-collecting.strategy";
import { WoodchopperDispatcherSampling } from "../src/woodchopper-dispatcher-sampling.strategy";
import { WoodchopperDispatcherSync } from "../src/woodchopper-dispatcher-sync.strategy";
import { WoodchopperSamplingComposite } from "../src/woodchopper-sampling-composite.strategy";
import { WoodchopperSamplingEveryNth } from "../src/woodchopper-sampling-every-nth.strategy";
import { WoodchopperSamplingPassLevel } from "../src/woodchopper-sampling-pass-level.strategy";
import { WoodchopperSinkCollecting } from "../src/woodchopper-sink-collecting.strategy";
import { WoodchopperSinkNoop } from "../src/woodchopper-sink-noop.strategy";
import * as mocks from "./mocks";

const two = tools.Int.positive(2);

describe("WoodchopperDispatcherSampling", () => {
  test("dispatch - every n-th", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);
    const sink = new WoodchopperSinkCollecting();
    const inner = new WoodchopperDispatcherSync(sink);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);

    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(true);

    expect(sink.entries).toEqual([mocks.GenericLogEntryInfo, mocks.GenericLogEntryInfo]);
  });

  test("dispatch - error and warn", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);
    const sink = new WoodchopperSinkCollecting();
    const inner = new WoodchopperDispatcherSync(sink);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);

    expect(dispatcher.dispatch(mocks.GenericLogEntryError)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryWarn)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryError)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryWarn)).toEqual(true);

    expect(sink.entries).toEqual([
      mocks.GenericLogEntryError,
      mocks.GenericLogEntryWarn,
      mocks.GenericLogEntryError,
      mocks.GenericLogEntryWarn,
    ]);
  });

  test("dispatch - mixed", () => {
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);
    const sink = new WoodchopperSinkCollecting();
    const inner = new WoodchopperDispatcherSync(sink);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);

    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(dispatcher.dispatch(mocks.GenericLogEntryError)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryWarn)).toEqual(true);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);

    expect(sink.entries).toEqual([
      mocks.GenericLogEntryError,
      mocks.GenericLogEntryInfo,
      mocks.GenericLogEntryWarn,
    ]);
  });

  test("dispatch - error - with diagnostics", async () => {
    const sink = new WoodchopperSinkNoop();
    using _ = spyOn(sink, "write").mockImplementation(mocks.throwIntentionalError);
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);
    const diagnostics = new WoodchopperDiagnosticsCollecting();
    const inner = new WoodchopperDispatcherSync(sink);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);
    dispatcher.onError = (error) => diagnostics.handle({ kind: "sink", error });

    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(diagnostics.entries.length).toEqual(0);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(diagnostics.entries.length).toEqual(1);

    expect(diagnostics.entries[0]).toMatchObject({
      kind: "sink",
      error: { message: mocks.IntentionalError },
    });
  });

  test("dispatch - error - without diagnostics", async () => {
    const sink = new WoodchopperSinkNoop();
    using _ = spyOn(sink, "write").mockImplementation(mocks.throwIntentionalError);
    const passthrough = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const everyNth = new WoodchopperSamplingEveryNth({ n: two });
    const sampling = new WoodchopperSamplingComposite([passthrough, everyNth]);
    const inner = new WoodchopperDispatcherSync(sink);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);

    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
    expect(dispatcher.dispatch(mocks.GenericLogEntryInfo)).toEqual(false);
  });

  test("close", () => {
    const sink = new WoodchopperSinkNoop();
    const inner = new WoodchopperDispatcherSync(sink);
    using innerDispatcherClose = spyOn(inner, "close");
    const sampling = new WoodchopperSamplingPassLevel([LogLevelEnum.error, LogLevelEnum.warn]);
    const dispatcher = new WoodchopperDispatcherSampling(inner, sampling);

    dispatcher.close();

    expect(innerDispatcherClose).toHaveBeenCalled();
  });
});
