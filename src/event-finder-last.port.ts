import type { EventStreamType } from "./event-stream.vo";
import type { GenericEvent, GenericEventSerialized } from "./event.types";

export interface EventFinderLastPort {
  findLast(
    stream: EventStreamType,
    names: ReadonlyArray<GenericEvent["name"]>,
  ): Promise<GenericEventSerialized | null>;
}
