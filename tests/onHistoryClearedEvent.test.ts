import { describe, expect, spyOn, test } from "bun:test";
import * as v from "valibot";
import * as History from "../src/modules/history";
import * as mocks from "./mocks";

const event = v.parse(History.Events.HistoryClearedEvent, {
  id: mocks.correlationId,
  correlationId: mocks.correlationId,
  name: "HISTORY_CLEARED_EVENT",
  payload: { subject: "order" },
  createdAt: mocks.TIME_ZERO.ms,
  stream: "history_order",
  version: 1,
  commit: mocks.SHA.value,
});

describe("onHistoryClearedEvent", () => {
  test("happy path", async () => {
    const projection = new mocks.HistoryProjection();
    using projectionClear = spyOn(projection, "clear");
    const handler = History.EventHandlers.onHistoryClearedEvent(projection);

    await handler(event);

    expect(projectionClear).toHaveBeenCalledWith("order");
  });
});
