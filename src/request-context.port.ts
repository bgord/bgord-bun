import type * as tools from "@bgord/tools";
import type { UUIDType } from "./uuid.vo";

export const RequestIdentityError = {
  Rejected: "shield.auth.rejected",
  NotAttached: "shield.auth.not.attached",
};

export interface RequestContext {
  readonly request: {
    readonly path: string;
    readonly method: string;
    url(): string;
    header(name: string): string | undefined;
    query(): Record<string, string | undefined>;
    queries(): Record<string, ReadonlyArray<string> | undefined>;
    params(): Record<string, string>;
    param(name: string): string | undefined;
    cookie(name: string): string | undefined;
    json(): Promise<Record<string, unknown>>;
    text(): Promise<string>;
    form(): Promise<FormData>;
    headers: () => Headers;
    headersObject: () => Record<string, string>;
  };

  readonly identity: {
    userId(): UUIDType | undefined;
    authenticatedUserId(): UUIDType;
    ip(): string | undefined;
    remoteIp(): string | undefined;
    ua(): string | undefined;
  };

  readonly middleware: {
    revision: { fromWeakETag(): tools.Revision; fromETag(): tools.Revision };
    timeZoneOffset(): tools.Duration;
    language(): tools.LanguageType;
  };
}

export interface HasRequestUrl {
  readonly request: { url(): string };
}

export interface HasRequestPath {
  readonly request: { readonly path: string };
}

export interface HasRequestMethod {
  readonly request: { readonly method: string };
}

export interface HasRequestHeader {
  readonly request: { header(name: string): string | undefined };
}

export interface HasRequestHeaders {
  readonly request: { headers: () => Headers };
}

export interface HasRequestHeadersObject {
  readonly request: { headersObject: () => Record<string, string> };
}

export interface HasRequestQuery {
  readonly request: { query(): Record<string, string | undefined> };
}

export interface HasRequestQueries {
  readonly request: { queries(): Record<string, ReadonlyArray<string> | undefined> };
}

export interface HasRequestParams {
  readonly request: { params(): Record<string, string> };
}

export interface HasRequestParam {
  readonly request: { param(name: string): string | undefined };
}

export interface HasRequestCookie {
  readonly request: { cookie(name: string): string | undefined };
}

export interface HasRequestJson {
  readonly request: { json(): Promise<Record<string, unknown>> };
}

export interface HasRequestText {
  readonly request: { text(): Promise<string> };
}

export interface HasRequestForm {
  readonly request: { form(): Promise<FormData> };
}

export interface HasIdentityUserId {
  readonly identity: { userId(): UUIDType | undefined };
}

export interface HasIdentityAuthenticatedUserId {
  readonly identity: { authenticatedUserId(): UUIDType };
}

export interface HasIdentityIp {
  readonly identity: { ip(): string | undefined };
}

export interface HasIdentityRemoteIp {
  readonly identity: { remoteIp(): string | undefined };
}

export interface HasIdentityUa {
  readonly identity: { ua(): string | undefined };
}

export interface HasMiddlewareRevision {
  readonly middleware: { revision: { fromWeakETag(): tools.Revision; fromETag(): tools.Revision } };
}

export interface HasMiddlewareTimeZoneOffset {
  readonly middleware: { timeZoneOffset(): tools.Duration };
}

export interface HasMiddlewareLanguage {
  readonly middleware: { language(): tools.LanguageType };
}
