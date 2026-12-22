import { describe, expect, spyOn, test } from "bun:test";
import { PrerequisiteVerifierSQLiteAdapter } from "../src/prerequisite-verifier-sqlite.adapter";
import { PrerequisiteVerification } from "../src/prerequisite-verifier.port";
import * as mocks from "./mocks";

describe("PrerequisiteVerifierSQLiteAdapter", () => {
  test("success", async () => {
    const sqlite = { query: () => ({ get: () => ({ tables: 1 }) }) };
    using query = spyOn(sqlite, "query");
    // @ts-expect-error Partial access
    const prerequisite = new PrerequisiteVerifierSQLiteAdapter({ sqlite });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.success);
    expect(query).toHaveBeenCalledWith("SELECT count(*) AS tables FROM sqlite_master;");
  });

  test("failure - schema is empty", async () => {
    const sqlite = { query: () => ({ get: () => ({ tables: 0 }) }) };
    // @ts-expect-error Partial access
    const prerequisite = new PrerequisiteVerifierSQLiteAdapter({ sqlite });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure("Schema unreadable"));
  });

  test("failure - schema is missing", async () => {
    const sqlite = { query: () => ({ get: () => undefined }) };
    // @ts-expect-error Partial access
    const prerequisite = new PrerequisiteVerifierSQLiteAdapter({ sqlite });

    expect(await prerequisite.verify()).toEqual(PrerequisiteVerification.failure("Schema unreadable"));
  });

  test("failure - error", async () => {
    const sqlite = { query: () => ({ get: mocks.throwIntentionalError }) };
    // @ts-expect-error Partial access
    const prerequisite = new PrerequisiteVerifierSQLiteAdapter({ sqlite });

    expect(await prerequisite.verify()).toMatchObject(
      PrerequisiteVerification.failure(mocks.IntentionalError),
    );
  });

  test("kind", () => {
    const sqlite = { query: () => ({ get: () => ({ tables: 1 }) }) };
    // @ts-expect-error Partial access
    const prerequisite = new PrerequisiteVerifierSQLiteAdapter({ sqlite });

    expect(prerequisite.kind).toEqual("sqlite");
  });
});
