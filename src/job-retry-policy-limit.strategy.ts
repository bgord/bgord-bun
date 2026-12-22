import * as tools from "@bgord/tools";
import type { JobRetryPolicyStrategy } from "./job-retry-policy.strategy";
import type { GenericJob } from "./job.types";

export class JobRetryPolicyLimitStrategy implements JobRetryPolicyStrategy {
  constructor(private readonly retries: tools.IntegerNonNegativeType) {}

  evaluate(job: GenericJob, _error: tools.NormalizedError): false | tools.Duration {
    if (job.revision >= this.retries) return false;
    return tools.Duration.ZERO;
  }
}
