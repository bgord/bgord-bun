import { describe, expect, test } from "bun:test";
import * as v from "valibot";
import { Port } from "../src/port.vo";
import { PrerequisiteVerifierPortAdapter } from "../src/prerequisite-verifier-port.adapter";
import { PrerequisiteVerification } from "../src/prerequisite-verifier.port";

// Port 0 lets the OS pick a free port, so parallel test runs do not collide
const occupy = () => Bun.listen({ hostname: "::", port: 0, socket: { data() {} } });

describe("PrerequisiteVerifierPortAdapter", () => {
  test("success", async () => {
    const released = occupy();
    const port = v.parse(Port, released.port);
    released.stop();

    const prerequisite = new PrerequisiteVerifierPortAdapter({ port });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
  });

  test("failure", async () => {
    using occupied = occupy();
    const port = v.parse(Port, occupied.port);

    const prerequisite = new PrerequisiteVerifierPortAdapter({ port });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure(`${port} port occupied`));
  });

  test("kind", () => {
    const prerequisite = new PrerequisiteVerifierPortAdapter({ port: v.parse(Port, 43210) });

    expect(prerequisite.kind).toEqual("port");
  });
});
