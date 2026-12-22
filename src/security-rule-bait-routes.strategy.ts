import * as v from "valibot";
import type { HasRequestPath } from "./request-context.port";
import { SecurityRuleName, type SecurityRuleNameType } from "./security-rule-name.vo";
import type { SecurityRuleStrategy } from "./security-rule.strategy";

export class SecurityRuleBaitRoutesStrategy implements SecurityRuleStrategy {
  private readonly routes: ReadonlyArray<string>;

  constructor(routes: ReadonlyArray<string>) {
    this.routes = routes.map((route) => this.normalize(route));
  }

  async isViolated(context: HasRequestPath): Promise<boolean> {
    return this.routes.includes(this.normalize(context.request.path));
  }

  private normalize(path: string): string {
    return path.toLowerCase().replace(/\/+$/, "");
  }

  get name(): SecurityRuleNameType {
    return v.parse(SecurityRuleName, "bait_routes");
  }
}
