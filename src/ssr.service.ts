import type { NonceProviderPort } from "./nonce-provider.port";
import type { NonceValueType } from "./nonce-value.vo";

export type SSRConfig = {
  csp: {
    scriptSources?: ReadonlyArray<string>;
    styleSources?: ReadonlyArray<string>;
    frameSources?: ReadonlyArray<string>;
    connectSources?: ReadonlyArray<string>;
    imgSources?: ReadonlyArray<string>;
  };
};
type Dependencies = { NonceProvider: NonceProviderPort };

export type SSRSecurityHeaders = {
  "Content-Security-Policy": string;
  "Permissions-Policy": string;
  "Cross-Origin-Opener-Policy": string;
  "Cross-Origin-Resource-Policy": string;
  "Referrer-Policy": string;
  "Strict-Transport-Security": string;
  "X-Content-Type-Options": string;
  "X-DNS-Prefetch-Control": string;
  "X-Download-Options": string;
  "X-Permitted-Cross-Domain-Policies": string;
  "X-XSS-Protection": string;
};

export class SSRService {
  constructor(
    private readonly deps: Dependencies,
    private readonly config?: SSRConfig,
  ) {}

  generateNonce(): NonceValueType {
    return this.deps.NonceProvider.generate();
  }

  secure(nonce: NonceValueType): SSRSecurityHeaders {
    const {
      scriptSources = [],
      styleSources = [],
      frameSources = [],
      connectSources = [],
      imgSources = [],
    } = this.config?.csp ?? {};

    const scripts = ["'self'", `'nonce-${nonce}'`, ...scriptSources].join(" ");
    const styles = ["'self'", `'nonce-${nonce}'`, ...styleSources].join(" ");
    const frames = frameSources.length > 0 ? frameSources.join(" ") : "'none'";
    const connections = ["'self'", ...connectSources].join(" ");
    const images = ["'self'", ...imgSources].join(" ");

    return {
      "Content-Security-Policy": [
        "default-src 'none'",
        "base-uri 'none'",
        "object-src 'none'",
        `frame-src ${frames}`,
        "frame-ancestors 'none'",
        `script-src ${scripts}`,
        `script-src-elem ${scripts}`,
        `style-src ${styles}`,
        "style-src-attr 'unsafe-inline'",
        `img-src ${images}`,
        "media-src 'self'",
        "font-src 'self'",
        `connect-src ${connections}`,
        "manifest-src 'self'",
        "form-action 'self'",
      ].join("; "),
      "Permissions-Policy": [
        "accelerometer=()",
        "autoplay=()",
        "camera=()",
        "fullscreen=(self)",
        "geolocation=()",
        "gyroscope=()",
        "magnetometer=()",
        "microphone=()",
        "payment=()",
        "usb=()",
      ].join(", "),
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Referrer-Policy": "no-referrer",
      "Strict-Transport-Security": "max-age=15552000; includeSubDomains",
      "X-Content-Type-Options": "nosniff",
      "X-DNS-Prefetch-Control": "off",
      "X-Download-Options": "noopen",
      "X-Permitted-Cross-Domain-Policies": "none",
      "X-XSS-Protection": "0",
    };
  }
}
