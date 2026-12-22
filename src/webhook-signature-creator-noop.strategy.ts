import type { WebhookSignatureCreatorStrategy } from "./webhook-signature-creator.strategy";
import type { WebhookSignatureType } from "./webhook-signature.vo";

export class WebhookSignatureCreatorNoopStrategy implements WebhookSignatureCreatorStrategy {
  constructor(private readonly signature: WebhookSignatureType) {}

  create(_body: string): WebhookSignatureType {
    return this.signature;
  }
}
