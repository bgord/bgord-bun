import type { EventInserterPort } from "./event-inserter.port";
import type { GenericEventSerialized } from "./event.types";

export class EventInserterNoopAdapter implements EventInserterPort {
  async insert(
    events: ReadonlyArray<GenericEventSerialized>,
  ): Promise<ReadonlyArray<GenericEventSerialized>> {
    return events;
  }
}
