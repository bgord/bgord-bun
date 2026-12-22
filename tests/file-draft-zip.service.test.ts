import { describe, expect, test } from "bun:test";
import * as tools from "@bgord/tools";
import { Hono } from "hono";
import * as v from "valibot";
import { FileDraftZip } from "../src/file-draft-zip.service";
import { FileDraft } from "../src/file-draft.service";
import * as mocks from "./mocks";

const bundle = v.parse(tools.Basename, "bundle");
const extension = v.parse(tools.Extension, "csv");

const first = v.parse(tools.Basename, "first");
const second = v.parse(tools.Basename, "second");

const content = "content";

class Draft extends FileDraft {
  constructor(
    basename: tools.BasenameType,
    extension: tools.ExtensionType,
    private readonly content: string,
  ) {
    super(basename, extension, tools.Mimes.text.mime);
  }

  async create(): Promise<BodyInit> {
    return this.content;
  }
}

class FailingDraft extends FileDraft {
  constructor() {
    super(v.parse(tools.Basename, "fail"), v.parse(tools.Extension, "txt"), tools.Mimes.text.mime);
  }

  async create(): Promise<BodyInit> {
    throw new Error(mocks.IntentionalError);
  }
}

describe("FileDraftZip", () => {
  test("create", async () => {
    const archive = new FileDraftZip(bundle, [
      new Draft(first, extension, content),
      new Draft(second, extension, content),
    ]);

    const body = await archive.create();
    const bytes = await new Response(body).bytes();
    const files = await new Bun.Archive(bytes, { format: "zip" }).files();

    expect([...files.keys()]).toEqual(["first.csv", "second.csv"]);
    expect(await files.get("first.csv")?.text()).toEqual(content);
    expect(await files.get("second.csv")?.text()).toEqual(content);
  });

  test("create - empty", async () => {
    const archive = new FileDraftZip(bundle, []);

    const body = await archive.create();
    const bytes = await new Response(body).bytes();
    const files = await new Bun.Archive(bytes, { format: "zip" }).files();

    expect(files.size).toEqual(0);
  });

  test("create - failure", async () => {
    const archive = new FileDraftZip(bundle, [new FailingDraft()]);

    await expect(async () => archive.create()).toThrow(mocks.IntentionalError);
  });

  test("getHeaders", async () => {
    const archive = new FileDraftZip(bundle, [new Draft(first, extension, content)]);

    expect(archive.getHeaders().toJSON()).toEqual({
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="bundle.zip"',
    });
  });

  test("toResponse - endpoint", async () => {
    const app = new Hono().get("/export", async () => {
      const archive = new FileDraftZip(bundle, [
        new Draft(first, extension, "a"),
        new Draft(second, extension, "b"),
      ]);

      return archive.toResponse();
    });

    const response = await app.request("/export");
    const files = await new Bun.Archive(await response.bytes(), { format: "zip" }).files();

    expect(response.status).toEqual(200);
    expect(response.headers.get("content-type")).toEqual("application/zip");
    expect(response.headers.get("content-disposition")).toEqual('attachment; filename="bundle.zip"');
    expect([...files.keys()]).toEqual(["first.csv", "second.csv"]);
    expect(await files.get("first.csv")?.text()).toEqual("a");
    expect(await files.get("second.csv")?.text()).toEqual("b");
  });
});
