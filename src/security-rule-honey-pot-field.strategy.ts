import * as v from "valibot";
import type { HasRequestForm, HasRequestJson } from "./request-context.port";
import { SecurityRuleName, type SecurityRuleNameType } from "./security-rule-name.vo";
import type { SecurityRuleStrategy } from "./security-rule.strategy";

export class SecurityRuleHoneyPotFieldStrategy implements SecurityRuleStrategy {
  constructor(private readonly field: string) {}

  async isViolated(context: HasRequestJson & HasRequestForm): Promise<boolean> {
    const body = await context.request.json();
    const form = await context.request.form();

    const value = body[this.field] ?? form.get(this.field);

    return value !== null && value !== "";
  }

  get name(): SecurityRuleNameType {
    return v.parse(SecurityRuleName, "honey_pot_field");
  }
}
