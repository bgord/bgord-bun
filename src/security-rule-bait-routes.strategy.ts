import * as v from "valibot";
import type { HasRequestPath } from "./request-context.port";
import { SecurityRuleName, type SecurityRuleNameType } from "./security-rule-name.vo";
import type { SecurityRuleStrategy } from "./security-rule.strategy";

export class SecurityRuleBaitRoutesStrategy implements SecurityRuleStrategy {
  constructor(private readonly routes: ReadonlyArray<string>) {}

  async isViolated(context: HasRequestPath): Promise<boolean> {
    return this.routes.includes(context.request.path.toLowerCase().replace(/\/+$/, ""));
  }

  get name(): SecurityRuleNameType {
    return v.parse(SecurityRuleName, "bait_routes");
  }
}
