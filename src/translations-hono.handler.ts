import type * as tools from "@bgord/tools";
import type { Handler } from "hono";
import type { HandlerHonoPort } from "./handler-hono.port";
import type { LanguageDetectorVariables } from "./language-detector-hono.middleware";
import type { Languages } from "./languages.vo";
import type { TranslationsProviderPort } from "./translations-provider.port";
import { TranslationsHandler } from "./translations.handler";

type Dependencies = { TranslationsProvider: TranslationsProviderPort };

export class TranslationsHonoHandler<T extends tools.LanguageType> implements HandlerHonoPort {
  private readonly handler: TranslationsHandler<T>;

  constructor(config: Languages<T>, deps: Dependencies) {
    this.handler = new TranslationsHandler(config, deps);
  }

  handle(): [Handler<{ Variables: LanguageDetectorVariables }>] {
    return [
      async (c) => {
        const language = c.get("language");
        const result = await this.handler.execute(language);

        return Response.json(result);
      },
    ];
  }
}
