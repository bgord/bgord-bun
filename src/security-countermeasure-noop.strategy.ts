import * as v from "valibot";
import {
  SecurityCountermeasureName,
  type SecurityCountermeasureNameType,
} from "./security-countermeasure-name.vo";
import type { SecurityAction, SecurityCountermeasureStrategy } from "./security-countermeasure.strategy";

export class SecurityCountermeasureNoopStrategy implements SecurityCountermeasureStrategy {
  async execute(): Promise<SecurityAction> {
    return { kind: "allow" };
  }

  get name(): SecurityCountermeasureNameType {
    return v.parse(SecurityCountermeasureName, "noop");
  }
}
