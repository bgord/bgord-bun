import { describe, expect, spyOn, test } from "bun:test";
import * as v from "valibot";
import { ApiVersionMiddleware } from "../src/api-version.middleware";
import { BuildInfo } from "../src/build-info.vo";
import { CacheRepositoryInMemoryAdapter } from "../src/cache-repository-in-memory.adapter";
import { CacheResolverReadThroughStrategy } from "../src/cache-resolver-read-through.strategy";
import { ClockSystemAdapter } from "../src/clock-system.adapter";
import { HashContentSha256Strategy } from "../src/hash-content-sha256.strategy";
import { ReactiveConfigNoopAdapter } from "../src/reactive-config-noop.adapter";
import * as mocks from "./mocks";

const CacheRepository = new CacheRepositoryInMemoryAdapter(
  { type: "infinite" },
  { Clock: new ClockSystemAdapter() },
);
const CacheResolver = new CacheResolverReadThroughStrategy({ CacheRepository });
const HashContent = new HashContentSha256Strategy();
const BuildInfoConfig = new ReactiveConfigNoopAdapter(BuildInfo, mocks.buildInfo);
const deps = { CacheResolver, HashContent, BuildInfoConfig };

const middleware = new ApiVersionMiddleware(deps);

describe("ApiVersionMiddleware", async () => {
  const subject = await HashContent.hash("api-version");

  test("happy path", async () => {
    using buildInfoRepositoryGet = spyOn(deps.BuildInfoConfig, "get");
    using cacheRepositoryGet = spyOn(CacheRepository, "get");

    expect(await middleware.evaluate()).toEqual(v.parse(BuildInfo.entries.version, mocks.version));
    expect(cacheRepositoryGet).toHaveBeenCalledWith(subject);

    expect(await middleware.evaluate()).toEqual(v.parse(BuildInfo.entries.version, mocks.version));
    expect(buildInfoRepositoryGet).toHaveBeenCalledTimes(1);
    expect(cacheRepositoryGet).toHaveBeenCalledWith(subject);

    await CacheRepository.flush();
  });
});
