import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { Hono } from "hono";
import * as v from "valibot";
import { FileDraft } from "../src/file-draft.service";

const basename = v.parse(tools.Basename, "alphabet");
const extension = v.parse(tools.Extension, "txt");
const mime = tools.Mimes.text.mime;
const filename = tools.Filename.fromPartsSafe(basename, extension);

class AlphabetFile extends FileDraft {
  constructor() {
    super(basename, extension, mime);
  }

  async create() {
    return "abc";
  }
}

class BinaryFile extends FileDraft {
  constructor() {
    super(basename, extension, mime);
  }

  async create() {
    return new TextEncoder().encode("abc").buffer;
  }
}

describe("FileDraft", () => {
  test("getters", () => {
    const file = new AlphabetFile();

    expect(file.filename).toEqual(filename);
    expect(file.mime.toString()).toEqual("text/plain");
    expect(file.getHeaders().get("content-type")).toEqual("text/plain");
    expect(file.getHeaders().get("content-disposition")).toEqual(`attachment; filename="alphabet.txt"`);
  });

  test("toResponse", async () => {
    const app = new Hono().get("/file", async () => new AlphabetFile().toResponse());

    const result = await app.request("/file");
    const text = await result.text();

    expect(result.status).toEqual(200);
    expect(text).toEqual("abc");
    expect(result.headers.get("content-type")).toEqual("text/plain");
    expect(result.headers.get("content-disposition")).toEqual(`attachment; filename="alphabet.txt"`);
  });

  test("toAttachment", async () => {
    expect(await new AlphabetFile().toAttachment()).toEqual({
      filename: filename.get(),
      contentType: "text/plain",
      content: Buffer.from("abc"),
    });
  });

  test("toAttachment - array buffer", async () => {
    expect(await new BinaryFile().toAttachment()).toEqual({
      filename: filename.get(),
      contentType: "text/plain",
      content: Buffer.from("abc"),
    });
  });
});
