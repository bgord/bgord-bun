import * as tools from "@bgord/tools";
import type { LoggerEntry } from "./logger.port";
import type { WoodchopperFormatterStrategy } from "./woodchopper-formatter.strategy";
import type { WoodchopperSinkStrategy } from "./woodchopper-sink.strategy";

/**
 * One write per event loop turn, instead of one write per log.
 *
 *   turn 1                  turn 2
 *   log log log ──┐         log ──┐
 *                 └─> emit        └─> emit
 *
 * Reaching the cap emits right away, which bounds memory in a loop that never yields.
 */
export abstract class WoodchopperSinkBuffered implements WoodchopperSinkStrategy {
  private readonly buffer: Array<string> = [];
  private scheduled?: ReturnType<typeof setImmediate>;

  constructor(
    private readonly formatter: WoodchopperFormatterStrategy,
    private readonly cap: tools.IntegerPositiveType = tools.Int.positive(256),
  ) {}

  protected abstract emit(payload: string): void;

  write(entry: LoggerEntry): void {
    this.buffer.push(this.formatter.format(entry));

    if (this.buffer.length >= this.cap) return this.flush();
    this.scheduled ??= setImmediate(() => this.flush());
  }

  close(): void {
    this.flush();
  }

  private flush(): void {
    if (this.buffer.length === 0) return;

    clearImmediate(this.scheduled);
    this.scheduled = undefined;

    const payload = this.buffer.join("");
    this.buffer.length = 0;

    this.emit(payload);
  }
}
