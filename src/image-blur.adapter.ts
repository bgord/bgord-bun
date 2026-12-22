// [BUN DEPENDENCY]
import type * as tools from "@bgord/tools";
import type { AtomicFileWriterPort } from "./atomic-file-writer.port";
import type { ImageBlurPort, ImageBlurStrategy } from "./image-blur.port";
import type { ImageSupportedType } from "./image.types";

type Dependencies = {
  AtomicFileWriter: AtomicFileWriterPort;
};

export class ImageBlurAdapter implements ImageBlurPort {
  constructor(private readonly deps: Dependencies) {}

  async blur(recipe: ImageBlurStrategy): Promise<tools.FilePathRelative | tools.FilePathAbsolute> {
    const final = recipe.output;

    const extension = final.getFilename().getExtension();
    const format = (extension === "jpg" ? "jpeg" : extension) as ImageSupportedType;

    const blurred = await Bun.file(recipe.input.get()).image().placeholder();
    const placeholder = Buffer.from(blurred.slice(blurred.indexOf(",") + 1), "base64");
    const bytes = await new Blob([placeholder]).image()[format]().bytes();

    await this.deps.AtomicFileWriter.write(final, bytes);

    return final;
  }
}
