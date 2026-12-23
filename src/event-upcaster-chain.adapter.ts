import type { EventUpcasterStep } from "./event-upcaster-step.vo";
import type { EventUpcasterPort } from "./event-upcaster.port";
import type { GenericEvent } from "./event.types";

const EventUpcasterChainAdapterError = {
  DuplicateStep: "event.upcaster.chain.duplicate.step",
  GapInChain: "event.upcaster.chain.gap",
  StartOffset: "event.upcaster.chain.start.offset",
};

type EventUpcasterChainConfig = Record<GenericEvent["name"], ReadonlyArray<EventUpcasterStep<any, any>>>;

export class EventUpcasterChainAdapter implements EventUpcasterPort {
  private readonly upcasters: EventUpcasterChainConfig;

  constructor(config: EventUpcasterChainConfig) {
    this.upcasters = Object.fromEntries(
      Object.entries(config).map(([name, chain]) => [
        name,
        chain.toSorted((a, b) => a.config.fromVersion - b.config.fromVersion),
      ]),
    );

    for (const chain of Object.values(this.upcasters)) {
      const versions = chain.map((step) => step.config.fromVersion);

      if (versions[0] !== 1) throw new Error(EventUpcasterChainAdapterError.StartOffset);
      if (new Set(versions).size !== versions.length) {
        throw new Error(EventUpcasterChainAdapterError.DuplicateStep);
      }
      if (versions.some((version, index) => version !== index + 1)) {
        throw new Error(EventUpcasterChainAdapterError.GapInChain);
      }
    }
  }

  upcast(event: GenericEvent): GenericEvent {
    const chain = this.upcasters[event.name];

    if (!chain) return event;

    return chain
      .filter((step) => step.config.fromVersion >= event.version)
      .reduce(
        (result, step) => ({
          ...result,
          version: step.config.toVersion,
          payload: step.config.upcast(result.payload),
        }),
        event,
      );
  }
}
