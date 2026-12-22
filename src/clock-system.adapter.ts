import * as tools from "@bgord/tools";
import type { ClockPort } from "./clock.port";

export class ClockSystemAdapter implements ClockPort {
  now(): tools.Timestamp {
    // eslint-disable-next-line no-restricted-globals
    return tools.Timestamp.fromNumber(Date.now());
  }
}
