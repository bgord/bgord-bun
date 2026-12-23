import type * as tools from "@bgord/tools";
import type {
  TranslationPlaceholderType,
  TranslationsKeyType,
  TranslationsType,
  TranslationVariableType,
} from "./translations-provider.port";

// {{name}}
const TranslationPlaceholder = /\{\{(\w+)\}\}/g;
// {{count|one=article|other=articles}} - captures the name and everything after the first pipe
const TranslationPluralBlock = /\{\{(\w+)\|([^{}]*)\}\}/g;
// one=article - splits on the first equals sign only
const TranslationPluralForm = /=(.*)/s;

export class TranslatorService {
  static use(translations: TranslationsType, language: tools.LanguageType) {
    const plurals = new Intl.PluralRules(language);

    return function translate(key: TranslationsKeyType, variables?: TranslationVariableType) {
      const translation = translations[key];

      if (!translation) return key;
      if (!variables) return translation;

      const pluralized = translation.replaceAll(
        TranslationPluralBlock,
        (block, placeholder: TranslationPlaceholderType, forms: string) => {
          const variable = variables[placeholder];

          if (variable === undefined) return block;

          const category = plurals.select(Number(variable));
          const candidates = new Map(
            forms.split("|").map((form) => form.split(TranslationPluralForm) as [string, string]),
          );

          return candidates.get(category) ?? candidates.get("other") ?? block;
        },
      );

      return pluralized.replaceAll(TranslationPlaceholder, (block, placeholder: TranslationPlaceholderType) =>
        String(variables[placeholder] ?? block),
      );
    };
  }
}
