import type { IdProviderPort } from "./id-provider.port";
import type { UUIDType } from "./uuid.vo";

export const IdProviderDeterministicAdapterError = {
  SequenceExhausted: "id.provider.deterministic.adapter.sequence.exhausted",
};

export class IdProviderDeterministicAdapter implements IdProviderPort {
  private readonly queue: Array<UUIDType>;

  constructor(sequence: ReadonlyArray<UUIDType>) {
    this.queue = [...sequence];
  }

  generate(): UUIDType {
    const next = this.queue.shift();

    if (!next) throw new Error(IdProviderDeterministicAdapterError.SequenceExhausted);
    return next;
  }
}
