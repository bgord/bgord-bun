import * as tools from "@bgord/tools";
import type { CacheRepositoryPort, CacheRepositoryTtlType } from "./cache-repository.port";
import type { CacheValueType } from "./cache-value.vo";
import type { ClockPort } from "./clock.port";
import type { Hash } from "./hash.vo";

type CacheRepositoryEntry = { value: string; expiresAt: tools.Timestamp | null };

type Config = CacheRepositoryTtlType & { capacity?: tools.IntegerPositiveType };

type Dependencies = { Clock: ClockPort };

export class CacheRepositoryInMemoryAdapter implements CacheRepositoryPort {
  private static readonly DEFAULT_CAPACITY = tools.Int.positive(100_000);

  private readonly store = new Map<string, CacheRepositoryEntry>();

  constructor(
    private readonly config: Config,
    private readonly deps: Dependencies,
  ) {}

  async get(subject: Hash): Promise<CacheValueType | null> {
    const entry = this.store.get(subject.get());

    if (entry === undefined) return null;

    if (entry.expiresAt?.isBefore(this.deps.Clock.now())) return null;

    return JSON.parse(entry.value);
  }

  async set(subject: Hash, value: CacheValueType): Promise<void> {
    const key = subject.get();
    const capacity = this.config.capacity ?? CacheRepositoryInMemoryAdapter.DEFAULT_CAPACITY;
    const expiresAt = this.config.type === "finite" ? this.deps.Clock.now().add(this.config.ttl) : null;

    try {
      // Map keeps insertion order: deleting first makes an overwritten key the newest
      this.store.delete(key);

      if (this.store.size >= capacity) {
        const oldest = this.store.keys().next().value as string;
        this.store.delete(oldest);
      }

      this.store.set(key, { value: JSON.stringify(value), expiresAt });
    } catch {}
  }

  async delete(subject: Hash): Promise<void> {
    this.store.delete(subject.get());
  }

  async flush(): Promise<void> {
    this.store.clear();
  }
}
