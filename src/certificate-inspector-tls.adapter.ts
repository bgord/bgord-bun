import tls from "node:tls";
import * as tools from "@bgord/tools";
import type { CertificateInspection, CertificateInspectorPort } from "./certificate-inspector.port";
import type { ClockPort } from "./clock.port";
import type { HostnameType } from "./hostname.vo";

type Dependencies = { Clock: ClockPort };

export class CertificateInspectorTLSAdapter implements CertificateInspectorPort {
  constructor(private readonly deps: Dependencies) {}

  async inspect(hostname: HostnameType): Promise<CertificateInspection> {
    return new Promise((resolve) => {
      const settle = (result: CertificateInspection) => {
        socket.destroy();
        resolve(result);
      };

      const socket = tls.connect(
        { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false },
        () => settle(this.examine(socket)),
      );

      socket.once("error", () => settle({ success: false }));
    });
  }

  private examine(socket: tls.TLSSocket): CertificateInspection {
    if (!socket.authorized) return { success: false };

    try {
      // eslint-disable-next-line no-restricted-globals
      const expiration = tools.Timestamp.fromNumber(new Date(socket.getPeerCertificate().valid_to).getTime());

      return { success: true, remaining: expiration.difference(this.deps.Clock.now()) };
    } catch {
      return { success: false };
    }
  }
}
