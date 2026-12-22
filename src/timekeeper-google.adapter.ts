import * as tools from "@bgord/tools";
import * as v from "valibot";
import type { TimekeeperPort } from "./timekeeper.port";

export class TimekeeperGoogleAdapter implements TimekeeperPort {
  static readonly URL = v.parse(tools.UrlWithoutSlash, "https://www.google.com/generate_204");

  async get(): Promise<tools.Timestamp | null> {
    try {
      const response = await fetch(TimekeeperGoogleAdapter.URL);
      const date = response.headers.get("Date");

      if (!date) return null;
      // eslint-disable-next-line no-restricted-globals
      return tools.Timestamp.fromNumber(new Date(date).getTime());
    } catch {
      return null;
    }
  }
}
