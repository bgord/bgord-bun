import type { ClockPort } from "./clock.port";
import { CorrelationStorage } from "./correlation-storage.service";
import type { LoggerPort } from "./logger.port";
import type { MailerTemplate } from "./mailer-template.vo";
import type { MailerPort } from "./mailer.port";
import { Stopwatch } from "./stopwatch.service";

export type MailerWithLoggerAdapterDependencies = { inner: MailerPort; Logger: LoggerPort; Clock: ClockPort };

export class MailerWithLoggerAdapter implements MailerPort {
  private readonly base = { component: "infra", operation: "mailer" };

  constructor(private readonly deps: MailerWithLoggerAdapterDependencies) {}

  async send(template: MailerTemplate): Promise<void> {
    const duration = new Stopwatch(this.deps);

    try {
      this.deps.Logger.debug({
        message: "Mailer attempt",
        correlationId: CorrelationStorage.get(),
        metadata: { template: template.toJSON() },
        ...this.base,
      });

      await this.deps.inner.send(template);

      this.deps.Logger.debug({
        message: "Mailer success",
        correlationId: CorrelationStorage.get(),
        metadata: { template: template.toJSON(), duration: duration.stop() },
        ...this.base,
      });
    } catch (error) {
      this.deps.Logger.error({
        message: "Mailer error",
        correlationId: CorrelationStorage.get(),
        error,
        metadata: { template: template.toJSON(), duration: duration.stop() },
        ...this.base,
      });

      throw error;
    }
  }

  async verify(): Promise<boolean> {
    return this.deps.inner.verify();
  }
}
