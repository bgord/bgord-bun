import { AsyncLocalStorage } from "node:async_hooks";
import type { CorrelationIdType } from "./correlation-id.vo";

type CorrelationContext = { correlationId: CorrelationIdType };

export const CorrelationStorageError = { Missing: "correlation.storage.missing" };

const registry = globalThis as unknown as Record<symbol, AsyncLocalStorage<CorrelationContext> | undefined>;

export class CorrelationStorage {
  static readonly GLOBAL_KEY = Symbol.for("bgord.CorrelationStorage");

  // Shared through globalThis, so that all loaded copies of the package use the same context
  private static readonly als = (registry[this.GLOBAL_KEY] ??= new AsyncLocalStorage<CorrelationContext>());

  static run<T>(correlationId: CorrelationIdType, action: () => T): T {
    return CorrelationStorage.als.run({ correlationId }, action);
  }

  static get(): CorrelationIdType {
    const context = CorrelationStorage.als.getStore();

    if (!context) throw new Error(CorrelationStorageError.Missing);
    return context.correlationId;
  }
}
