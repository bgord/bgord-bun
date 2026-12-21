import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { RedactorMetadataCompactArray } from "../src/redactor-metadata-compact-array.strategy";

const redactor = new RedactorMetadataCompactArray({ maxItems: tools.Int.positive(1) });

describe("RedactorMetadataCompactArray", () => {
  test("redact - default max items", () => {
    const redactor = new RedactorMetadataCompactArray();
    const input = { metadata: Array.from({ length: 21 }).map(() => "user") };

    // @ts-expect-error Changed schema assertion
    expect(redactor.redact(input)).toEqual({ metadata: { type: "Array", length: 21 } });
  });

  test("redact - max items", () => {
    const input = { metadata: ["admin"] };

    expect(redactor.redact(input)).toEqual(input);
  });

  test("redact - below max items", () => {
    const input = { metadata: [] };

    expect(redactor.redact(input)).toEqual(input);
  });

  test("redact - metadata array", () => {
    const input = { metadata: ["admin", "user"] };

    // @ts-expect-error Changed schema assertion
    expect(redactor.redact(input)).toEqual({ metadata: { type: "Array", length: 2 } });
  });

  test("redact - array inside metadata", () => {
    const input = { metadata: { users: ["admin", "user"] } };

    // @ts-expect-error Changed schema assertion
    expect(redactor.redact(input)).toEqual({ metadata: { users: { type: "Array", length: 2 } } });
  });

  test("redact - noop - not plain object", () => {
    const input = 5;

    expect(redactor.redact(input)).toEqual(input);
  });

  test("redact - noop - metadata property", () => {
    const input = { message: "message" };

    expect(redactor.redact(input)).toEqual(input);
    expect("metadata" in redactor.redact(input)).toEqual(false);
  });

  test("redact - noop - metadata - not an array", () => {
    const input = { metadata: 5 };

    expect(redactor.redact(input)).toEqual(input);
  });

  test("redact - noop - metadata - no array inside", () => {
    const input = { metadata: { users: 1 } };

    expect(redactor.redact(input)).toEqual(input);
  });
});
