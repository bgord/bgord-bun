import type { EventUpcasterPort } from "./event-upcaster.port";
import type { GenericEvent } from "./event.types";

export class EventUpcasterNoopAdapter implements EventUpcasterPort {
  upcast(event: GenericEvent): GenericEvent {
    return event;
  }
}
