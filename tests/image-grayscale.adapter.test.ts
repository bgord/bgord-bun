import { describe, expect, spyOn, test } from "bun:test";
import { AtomicFileWriterNoopAdapter } from "../src/atomic-file-writer-noop.adapter";
import { ImageGrayscaleAdapter } from "../src/image-grayscale.adapter";
import type {
  ImageGrayscaleInPlaceStrategy,
  ImageGrayscaleOutputPathStrategy,
} from "../src/image-grayscale.port";
import * as testcase from "./testcases";

const grayscaled = new TextEncoder().encode("grayscale").buffer;

const AtomicFileWriter = new AtomicFileWriterNoopAdapter();
const deps = { AtomicFileWriter };

const adapter = new ImageGrayscaleAdapter(deps);

const image = {
  modulate: () => image,
  webp: () => ({ bytes: () => grayscaled }),
  png: () => ({ bytes: () => grayscaled }),
  jpeg: () => ({ bytes: () => grayscaled }),
};

describe("ImageGrayscaleAdapter", () => {
  test("in_place - absolute", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    using modulate = spyOn(image, "modulate");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageGrayscaleInPlaceStrategy = {
      strategy: "in_place",
      input: testcase.images.in_place.absolute.input,
    };

    expect(await adapter.grayscale(recipe)).toEqual(testcase.images.in_place.absolute.input);
    expect(modulate).toHaveBeenCalledWith({ saturation: 0 });
    expect(write).toHaveBeenCalledWith(testcase.images.in_place.absolute.input, grayscaled);
  });

  test("in_place - relative", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    using png = spyOn(image, "png");
    using modulate = spyOn(image, "modulate");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageGrayscaleInPlaceStrategy = {
      strategy: "in_place",
      input: testcase.images.in_place.relative.input,
    };

    expect(await adapter.grayscale(recipe)).toEqual(testcase.images.in_place.relative.input);
    expect(modulate).toHaveBeenCalledWith({ saturation: 0 });
    expect(write).toHaveBeenCalledWith(testcase.images.in_place.relative.input, grayscaled);
    expect(png).toHaveBeenCalledTimes(1);
  });

  test("output_path - absolute", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    using modulate = spyOn(image, "modulate");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageGrayscaleOutputPathStrategy = {
      strategy: "output_path",
      input: testcase.images.output_path.absolute.input,
      output: testcase.images.output_path.absolute.output,
    };

    expect(await adapter.grayscale(recipe)).toEqual(testcase.images.output_path.absolute.output);
    expect(modulate).toHaveBeenCalledWith({ saturation: 0 });
    expect(write).toHaveBeenCalledWith(testcase.images.output_path.absolute.output, grayscaled);
  });

  test("jpg_to_jpeg", async () => {
    // @ts-expect-error Partial access
    using _ = spyOn(Bun, "file").mockReturnValue({ image: () => image });
    using modulate = spyOn(image, "modulate");
    using write = spyOn(AtomicFileWriter, "write");

    const recipe: ImageGrayscaleInPlaceStrategy = {
      strategy: "in_place",
      input: testcase.images.jpg_to_jpeg.input,
    };

    expect(await adapter.grayscale(recipe)).toEqual(testcase.images.jpg_to_jpeg.input);
    expect(modulate).toHaveBeenCalledWith({ saturation: 0 });
    expect(write).toHaveBeenCalledWith(testcase.images.jpg_to_jpeg.input, grayscaled);
  });
});
