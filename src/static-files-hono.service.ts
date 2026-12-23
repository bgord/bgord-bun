// [BUN DEPENDENCY]

import { serveStatic } from "@hono/bun";
import { Hono } from "hono";
import { etag } from "hono/etag";
import { secureHeaders } from "hono/secure-headers";
import type { CacheControlStrategy } from "./cache-control.strategy";
import { RequestContextHonoAdapter } from "./request-context-hono.adapter";

// Headers depend on the response, so secureHeaders runs after next() and has nothing left to call
const noop = async () => {};

const staticAssetHeaders = secureHeaders({
  crossOriginResourcePolicy: "same-origin",
  crossOriginOpenerPolicy: "same-origin",
  crossOriginEmbedderPolicy: "require-corp",
  referrerPolicy: "no-referrer",
  xContentTypeOptions: "nosniff",
  xFrameOptions: false,
  xXssProtection: false,
});

const staticDocumentHeaders = secureHeaders({
  crossOriginResourcePolicy: "same-origin",
  contentSecurityPolicy: {
    defaultSrc: ["'none'"],
    baseUri: ["'none'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'"],
    fontSrc: ["'self'"],
    mediaSrc: ["'self'"],
    connectSrc: ["'self'"],
    manifestSrc: ["'self'"],
    formAction: ["'self'"],
  },
  permissionsPolicy: {
    accelerometer: [],
    autoplay: [],
    camera: [],
    fullscreen: ["self"],
    geolocation: [],
    gyroscope: [],
    magnetometer: [],
    microphone: [],
    payment: [],
    usb: [],
  },
  xFrameOptions: false,
  xXssProtection: false,
});

type StaticFilesOptions = { root?: string };

export class StaticFilesHono {
  static handle(path: string, strategy: CacheControlStrategy, options?: StaticFilesOptions) {
    return {
      [path]: new Hono().use(
        path,
        async (context, next) => {
          await next();

          if (context.res.status === 304) return;

          const isHtml = context.res.headers.get("Content-Type")?.startsWith("text/html");
          const secure = isHtml ? staticDocumentHeaders : staticAssetHeaders;

          await secure(context, noop);
        },
        etag(),
        serveStatic({
          root: options?.root,
          precompressed: true,
          onFound: (_, context) => {
            const value = strategy.resolve(new RequestContextHonoAdapter(context));

            if (value) context.header("Cache-Control", value);
          },
        }),
      ).fetch,
    };
  }
}
