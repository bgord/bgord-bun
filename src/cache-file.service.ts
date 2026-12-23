import type { HashFileResult } from "./hash-file.port";

type CacheFileOverridesType = Record<string, string>;

interface CacheFileHandler {
  notModified(options: HashFileResult, overrides?: CacheFileOverridesType): Response;

  fresh(options: HashFileResult, overrides?: CacheFileOverridesType): Headers;
}

const revalidationHeaders = (options: HashFileResult) => ({
  ETag: options.etag.get(),
  "Cache-Control": "private, max-age=0, must-revalidate",
  // eslint-disable-next-line no-restricted-globals
  "Last-Modified": new Date(options.lastModified.ms).toUTCString(),
  Vary: "Authorization, Cookie",
});

export const CacheFileMustRevalidate: CacheFileHandler = {
  notModified(options, overrides = {}) {
    return new Response(null, { status: 304, headers: { ...revalidationHeaders(options), ...overrides } });
  },

  fresh(options, overrides = {}) {
    return new Headers({
      ...revalidationHeaders(options),
      "Content-Type": options.mime.toString(),
      "Content-Length": options.size.toBytes().toString(),
      ...overrides,
    });
  },
};
