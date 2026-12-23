import { describe, expect, spyOn, test } from "bun:test";
import { AtomicFileWriterNoopAdapter } from "../src/atomic-file-writer-noop.adapter";
import { ImageBlurAdapter } from "../src/image-blur.adapter";
import type { ImageBlurStrategy } from "../src/image-blur.port";
import * as testcase from "./testcases";

const AtomicFileWriter = new AtomicFileWriterNoopAdapter();
const deps = { AtomicFileWriter };

const adapter = new ImageBlurAdapter(deps);

const encoded = new TextEncoder().encode("encoded").buffer;

const image = { placeholder: async () => "data:image/png;base64,bW9jay1kYXRh" };
const placeholder = {
  webp: () => ({ bytes: () => encoded }),
  png: () => ({ bytes: () => encoded }),
  jpeg: () => ({ bytes: () => encoded }),
};

describe("ImageBlurAdapter", () => {
  test("output_path - absolute", async () => {
    // @ts-expect-error Partial access
    using file = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    // @ts-expect-error Partial access
    using reencode = spyOn(Blob.prototype, "image").mockReturnValue(placeholder);
    using webp = spyOn(placeholder, "webp");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageBlurStrategy = {
      input: testcase.images.output_path.absolute.input,
      output: testcase.images.output_path.absolute.output,
    };

    expect(await adapter.blur(recipe)).toEqual(testcase.images.output_path.absolute.output);
    expect(file).toHaveBeenCalledWith(testcase.images.output_path.absolute.input.get());
    expect(await (reencode.mock.contexts[0] as Blob).text()).toEqual("mock-data");
    expect(webp).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(testcase.images.output_path.absolute.output, encoded);
  });

  test("output_path - relative", async () => {
    // @ts-expect-error Partial access
    using file = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    // @ts-expect-error Partial access
    using reencode = spyOn(Blob.prototype, "image").mockReturnValue(placeholder);
    using png = spyOn(placeholder, "png");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageBlurStrategy = {
      input: testcase.images.output_path.relative.input,
      output: testcase.images.output_path.relative.output,
    };

    expect(await adapter.blur(recipe)).toEqual(testcase.images.output_path.relative.output);
    expect(file).toHaveBeenCalledWith(testcase.images.output_path.relative.input.get());
    expect(await (reencode.mock.contexts[0] as Blob).text()).toEqual("mock-data");
    expect(png).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(testcase.images.output_path.relative.output, encoded);
  });

  test("jpg_to_jpeg", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    // @ts-expect-error Partial access
    using reencode = spyOn(Blob.prototype, "image").mockReturnValue(placeholder);
    using jpeg = spyOn(placeholder, "jpeg");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageBlurStrategy = {
      input: testcase.images.output_path.absolute.input,
      output: testcase.images.jpg_to_jpeg.input,
    };

    expect(await adapter.blur(recipe)).toEqual(testcase.images.jpg_to_jpeg.input);
    expect(await (reencode.mock.contexts[0] as Blob).text()).toEqual("mock-data");
    expect(jpeg).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(testcase.images.jpg_to_jpeg.input, encoded);
  });
});
