import * as v from "valibot";
import { SecurityRuleName, type SecurityRuleNameType } from "./security-rule-name.vo";
import type { SecurityRuleStrategy } from "./security-rule.strategy";

export class SecurityRulePassStrategy implements SecurityRuleStrategy {
  async isViolated(): Promise<boolean> {
    return false;
  }

  get name(): SecurityRuleNameType {
    return v.parse(SecurityRuleName, "pass");
  }
}
