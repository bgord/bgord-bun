import * as tools from "@bgord/tools";
import type { ClockPort } from "./clock.port";
import { CorrelationStorage } from "./correlation-storage.service";
import type { LoggerPort } from "./logger.port";
import type { PdfGeneratorPort, PdfGeneratorTemplateType } from "./pdf-generator.port";
import { Stopwatch } from "./stopwatch.service";

type Dependencies = { Logger: LoggerPort; Clock: ClockPort; inner: PdfGeneratorPort };

export class PdfGeneratorWithLoggerAdapter implements PdfGeneratorPort {
  private readonly base = { component: "infra", operation: "pdf_generator" };

  constructor(private readonly deps: Dependencies) {}

  async request(template: PdfGeneratorTemplateType, data: Record<string, unknown>): Promise<ArrayBuffer> {
    const duration = new Stopwatch(this.deps);

    try {
      this.deps.Logger.debug({
        message: "PDF generator attempt",
        correlationId: CorrelationStorage.get(),
        metadata: { template },
        ...this.base,
      });

      const pdf = await this.deps.inner.request(template, data);
      const size = tools.Size.fromBytes(pdf.byteLength);

      this.deps.Logger.debug({
        message: "PDF generator success",
        correlationId: CorrelationStorage.get(),
        metadata: { size, duration: duration.stop() },
        ...this.base,
      });

      return pdf;
    } catch (error) {
      this.deps.Logger.error({
        message: "PDF generator error",
        correlationId: CorrelationStorage.get(),
        error,
        metadata: { template, duration: duration.stop() },
        ...this.base,
      });

      throw error;
    }
  }
}
