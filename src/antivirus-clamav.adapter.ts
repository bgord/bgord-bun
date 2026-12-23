// [BUN DEPENDENCY]
import type * as tools from "@bgord/tools";
import { type AntivirusPort, AntivirusPortError, type AntivirusScanResult } from "./antivirus.port";

export type AntivirusClamavAdapterConfig = { timeout: tools.Duration };

export class AntivirusClamavAdapter implements AntivirusPort {
  private readonly signature = /:\s+(?<signature>.+)\s+FOUND\s*$/m;

  constructor(private readonly config: AntivirusClamavAdapterConfig) {}

  async scan(bytes: Uint8Array): Promise<AntivirusScanResult> {
    const antivirus = Bun.spawn({
      cmd: ["clamscan", "--infected", "--no-summary", "--stdout", "-"],
      stdin: bytes,
      stdout: "pipe",
      stderr: "pipe",
      timeout: this.config.timeout.ms,
      killSignal: "SIGKILL",
    });

    const [stdout, stderr] = await Promise.all([
      new Response(antivirus.stdout).text(),
      new Response(antivirus.stderr).text(),
      antivirus.exited,
    ]);

    if (antivirus.exitCode === 0) return { clean: true };

    if (antivirus.exitCode === 1) {
      const signature = stdout.match(this.signature)?.groups?.["signature"] ?? "unknown";

      return { clean: false, signature };
    }

    throw new Error(AntivirusPortError.ScanFailed, { cause: stderr });
  }
}
