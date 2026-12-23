import { describe, expect, spyOn, test } from "bun:test";
import tls from "node:tls";
import * as tools from "@bgord/tools";
import { CertificateInspectorTLSAdapter } from "../src/certificate-inspector-tls.adapter";
import { ClockFixedAdapter } from "../src/clock-fixed.adapter";
import * as mocks from "./mocks";

const Clock = new ClockFixedAdapter(mocks.TIME_ZERO);
const deps = { Clock };

const adapter = new CertificateInspectorTLSAdapter(deps);

describe("CertificateInspectorTLSAdapter", () => {
  test("success - remaining 30 days", async () => {
    // eslint-disable-next-line no-restricted-globals
    const valid_to = new Date(mocks.TIME_ZERO.add(tools.Duration.Days(30)).ms).toUTCString();
    const socket = { ...mocks.tlsSocket, getPeerCertificate: () => ({ valid_to }) };
    using destroy = spyOn(socket, "destroy");
    using tlsConnect = spyOn(tls, "connect").mockImplementation((_: any, onSecure: any) => {
      queueMicrotask(onSecure);
      return socket;
    });

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: true, remaining: tools.Duration.Days(30) });
    expect(tlsConnect).toHaveBeenCalledWith(
      { host: mocks.hostname, port: 443, rejectUnauthorized: false, servername: mocks.hostname },
      expect.any(Function),
    );
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  test("success - expired 2 days ago", async () => {
    // eslint-disable-next-line no-restricted-globals
    const valid_to = new Date(mocks.TIME_ZERO.add(tools.Duration.Days(-2)).ms).toUTCString();
    const socket = { ...mocks.tlsSocket, getPeerCertificate: () => ({ valid_to }) };
    using _ = spyOn(tls, "connect").mockImplementation((_: any, onSecure: any) => {
      queueMicrotask(onSecure);
      return socket;
    });

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: true, remaining: tools.Duration.Days(-2) });
  });

  test("failure - connection error", async () => {
    const socket = { ...mocks.tlsSocket };
    using destroy = spyOn(socket, "destroy");
    using once = spyOn(socket, "once").mockImplementation((_: any, onError: any) => queueMicrotask(onError));
    using _ = spyOn(tls, "connect").mockReturnValue(socket);

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: false });
    expect(once).toHaveBeenCalledWith("error", expect.any(Function));
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  test("failure - unauthorized certificate", async () => {
    // eslint-disable-next-line no-restricted-globals
    const valid_to = new Date(mocks.TIME_ZERO.add(tools.Duration.Days(30)).ms).toUTCString();
    const socket = { ...mocks.tlsSocket, authorized: false, getPeerCertificate: () => ({ valid_to }) };
    using _ = spyOn(tls, "connect").mockImplementation((_: any, onSecure: any) => {
      queueMicrotask(onSecure);
      return socket;
    });

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: false });
  });

  test("failure - missing certificate", async () => {
    const socket = mocks.tlsSocket;
    using _ = spyOn(tls, "connect").mockImplementation((_: any, onSecure: any) => {
      queueMicrotask(onSecure);
      return socket;
    });

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: false });
  });

  test("failure - invalid certificate valid_to", async () => {
    const socket = { ...mocks.tlsSocket, getPeerCertificate: () => ({ valid_to: "not-a-date" }) };
    using _ = spyOn(tls, "connect").mockImplementation((_: any, onSecure: any) => {
      queueMicrotask(onSecure);
      return socket;
    });

    const result = await adapter.inspect(mocks.hostname);

    expect(result).toEqual({ success: false });
  });
});
