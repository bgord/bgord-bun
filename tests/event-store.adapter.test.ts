import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import type { GenericEvent, GenericEventSerialized } from "../src/event.types";
import { EventEnvelopeSchema } from "../src/event-envelope";
import { EventFinderLastNoopAdapter } from "../src/event-finder-last-noop.adapter";
import { EventFinderNoopAdapter } from "../src/event-finder-noop.adapter";
import { EventInserterNoopAdapter } from "../src/event-inserter-noop.adapter";
import { EventStoreAdapter } from "../src/event-store.adapter";
import { EventStream } from "../src/event-stream.vo";
import { EventUpcasterChainAdapter } from "../src/event-upcaster-chain.adapter";
import { EventUpcasterStep } from "../src/event-upcaster-step.vo";
import { EventValidatorRegistryAdapter } from "../src/event-validator-registry.adapter";
import * as System from "../src/modules/system";
import { PayloadSerializerCollectingAdapter } from "../src/payload-serializer-collecting.adapter";
import { PayloadSerializerJsonAdapter } from "../src/payload-serializer-json.adapter";
import * as mocks from "./mocks";

type PassageOfTimeEvent = System.Events.HourHasPassedEventType | System.Events.MinuteHasPassedEventType;

const registry = new EventValidatorRegistryAdapter<PassageOfTimeEvent>({
  [System.Events.HOUR_HAS_PASSED_EVENT]: System.Events.HourHasPassedEvent,
  [System.Events.MINUTE_HAS_PASSED_EVENT]: System.Events.MinuteHasPassedEvent,
});
const serializer = new PayloadSerializerJsonAdapter();

const serialized = (event: GenericEvent): GenericEventSerialized => ({
  ...event,
  payload: JSON.stringify(event.payload),
});

const finder = new EventFinderNoopAdapter([]);
const finderLast = new EventFinderLastNoopAdapter(null);
const inserter = new EventInserterNoopAdapter();

const HourHasPassedEventV2 = v.object({
  ...EventEnvelopeSchema,
  version: v.literal(2),
  name: v.literal(System.Events.HOUR_HAS_PASSED_EVENT),
  payload: v.object({ timestamp: tools.TimestampValue, source: v.string() }),
});

type HourHasPassedEventV2Type = v.InferOutput<typeof HourHasPassedEventV2>;

const upcaster = new EventUpcasterChainAdapter({
  HOUR_HAS_PASSED_EVENT: [
    new EventUpcasterStep<System.Events.HourHasPassedEventType, HourHasPassedEventV2Type>({
      fromVersion: 1,
      toVersion: 2,
      upcast: (payload) => ({ ...payload, source: "system" }),
    }),
  ],
});

const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer });

describe("EventStoreAdapter", () => {
  test("find - no events", async () => {
    expect(await store.find(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual([]);
  });

  test("find - one event", async () => {
    const finder = new EventFinderNoopAdapter([serialized(mocks.GenericHourHasPassedEvent)]);
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer });

    expect(await store.find(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual([
      mocks.GenericHourHasPassedEvent,
    ]);
  });

  test("find - multiple events", async () => {
    const finder = new EventFinderNoopAdapter([
      serialized(mocks.GenericHourHasPassedEvent),
      serialized(mocks.GenericMinuteHasPassedEvent),
    ]);
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer });

    expect(await store.find(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual([
      mocks.GenericHourHasPassedEvent,
      mocks.GenericMinuteHasPassedEvent,
    ]);
  });

  test("find - with upcaster", async () => {
    const registry = new EventValidatorRegistryAdapter<HourHasPassedEventV2Type>({
      [System.Events.HOUR_HAS_PASSED_EVENT]: HourHasPassedEventV2,
    });

    const finder = new EventFinderNoopAdapter([serialized(mocks.GenericHourHasPassedEvent)]);
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer, upcaster });

    expect(await store.find(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual([
      {
        ...mocks.GenericHourHasPassedEvent,
        version: 2,
        payload: { ...mocks.GenericHourHasPassedEvent.payload, source: "system" },
      },
    ]);
  });

  test("findLast - no events", async () => {
    expect(await store.findLast(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual(null);
  });

  test("findLast - with upcaster", async () => {
    const registry = new EventValidatorRegistryAdapter<HourHasPassedEventV2Type>({
      [System.Events.HOUR_HAS_PASSED_EVENT]: HourHasPassedEventV2,
    });

    const finderLast = new EventFinderLastNoopAdapter(serialized(mocks.GenericHourHasPassedEvent));
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer, upcaster });

    expect(await store.findLast(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual({
      ...mocks.GenericHourHasPassedEvent,
      version: 2,
      payload: { ...mocks.GenericHourHasPassedEvent.payload, source: "system" },
    });
  });

  test("findLast", async () => {
    const finderLast = new EventFinderLastNoopAdapter(serialized(mocks.GenericHourHasPassedEvent));
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer });

    expect(await store.findLast(registry, mocks.GenericHourHasPassedEvent.stream)).toEqual(
      mocks.GenericHourHasPassedEvent,
    );
  });

  test("save - no events", async () => {
    expect(await store.save([])).toEqual([]);
  });

  test("save - one event", async () => {
    expect(await store.save([mocks.GenericHourHasPassedEvent])).toEqual([mocks.GenericHourHasPassedEvent]);
  });

  test("save - multiple events", async () => {
    expect(await store.save([mocks.GenericHourHasPassedEvent, mocks.GenericMinuteHasPassedEvent])).toEqual([
      mocks.GenericHourHasPassedEvent,
      mocks.GenericMinuteHasPassedEvent,
    ]);
  });

  test("save - serialization", async () => {
    const serializer = new PayloadSerializerCollectingAdapter();
    const store = new EventStoreAdapter({ finder, finderLast, inserter, serializer });

    await store.save([mocks.GenericHourHasPassedEvent]);

    expect(serializer.serialized).toEqual([mocks.GenericHourHasPassedEvent.payload]);
  });

  test("save - unique stream", async () => {
    const event = { ...mocks.GenericMinuteHasPassedEvent, stream: v.parse(EventStream, "unique_stream") };

    await expect(async () => store.save([mocks.GenericHourHasPassedEvent, event])).toThrow(
      "event.store.adapter.error.unique.stream",
    );
  });
});
