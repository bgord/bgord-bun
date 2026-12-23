import type { LoggerEntry } from "./logger.port";
import type { WoodchopperSamplingStrategy } from "./woodchopper-sampling.strategy";

export class WoodchopperSamplingComposite implements WoodchopperSamplingStrategy {
  constructor(private readonly strategies: ReadonlyArray<WoodchopperSamplingStrategy>) {}

  decide(entry: LoggerEntry): boolean {
    return this.strategies.some((strategy) => strategy.decide(entry));
  }
}
