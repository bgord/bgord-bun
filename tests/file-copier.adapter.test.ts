import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { FileCopierAdapter } from "../src/file-copier.adapter";
import * as mocks from "./mocks";
import * as testcases from "./testcases";

const content = "abc";

const FileCopier = new FileCopierAdapter();

describe("FileCopierAdapter", () => {
  test("happy path - string", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue(content);
    using bunWrite = spyOn(Bun, "write").mockResolvedValue(0);
    const output = "package.json.gz";

    await FileCopier.copy(testcases.file.input.string, output);

    expect(bunWrite).toHaveBeenCalledWith("package.json.gz", content);
  });

  test("happy path - relative", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue(content);
    using bunWrite = spyOn(Bun, "write").mockResolvedValue(0);
    const output = tools.FilePathRelative.fromString("users/package.json.gz");

    await FileCopier.copy(testcases.file.input.relative, output);

    expect(bunWrite).toHaveBeenCalledWith("users/package.json.gz", content);
  });

  test("happy path - absolute", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue(content);
    using bunWrite = spyOn(Bun, "write").mockResolvedValue(0);
    const output = tools.FilePathAbsolute.fromString("/users/package.json.gz");

    await FileCopier.copy(testcases.file.input.absolute, output);

    expect(bunWrite).toHaveBeenCalledWith("/users/package.json.gz", content);
  });

  test("throw an error", async () => {
    using _ = spyOn(Bun, "file").mockImplementation(mocks.throwIntentionalError);
    const output = tools.FilePathAbsolute.fromString("/users/package.json");

    await expect(async () => FileCopier.copy(testcases.file.input.absolute, output)).toThrow(
      mocks.IntentionalError,
    );
  });
});
