import { describe, expect, spyOn, test } from "bun:test";
import * as v from "valibot";
import * as History from "../src/modules/history";
import * as mocks from "./mocks";

const event = v.parse(History.Events.HistoryPopulatedEvent, {
  id: mocks.correlationId,
  correlationId: mocks.correlationId,
  name: "HISTORY_POPULATED_EVENT",
  payload: {
    id: mocks.correlationId,
    operation: "add",
    subject: "order",
    payload: { id: mocks.correlationId },
  },
  createdAt: mocks.TIME_ZERO.ms,
  stream: "history_order",
  version: 1,
  commit: mocks.SHA.value,
});

describe("onHistoryPopulatedEvent", () => {
  test("happy path", async () => {
    const projection = new mocks.HistoryProjection();
    using projectionAppend = spyOn(projection, "append");
    const handler = History.EventHandlers.onHistoryPopulatedEvent(projection);

    await handler(event);

    expect(projectionAppend).toHaveBeenCalledWith({
      createdAt: event.createdAt,
      id: event.id,
      operation: event.payload.operation,
      payload: JSON.stringify(event.payload.payload),
      subject: event.payload.subject,
    });
  });
});
