import type { MailerTemplate } from "./mailer-template.vo";
import type { MailerPort } from "./mailer.port";

export class MailerNoopAdapter implements MailerPort {
  async send(_template: MailerTemplate): Promise<void> {}

  async verify(): Promise<boolean> {
    return true;
  }
}
