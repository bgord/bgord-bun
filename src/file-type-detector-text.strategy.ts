import type * as tools from "@bgord/tools";
import type { FileTypeDetectorStrategy } from "./file-type-detector.strategy";

// Same prefix length as browsers use for MIME sniffing
const PREFIX_LENGTH = 1445;

// \t \n \f \r
const ALLOWED_CONTROL_BYTES = [0x09, 0x0a, 0x0c, 0x0d];

const isControlByte = (byte: number) =>
  (byte < 0x20 && !ALLOWED_CONTROL_BYTES.includes(byte)) || byte === 0x7f;

export class FileTypeDetectorTextStrategy implements FileTypeDetectorStrategy {
  constructor(private readonly mime: tools.Mime) {}

  async detect(file: File): Promise<tools.Mime | null> {
    const prefix = new Uint8Array(await file.slice(0, PREFIX_LENGTH).arrayBuffer());

    if (prefix.length === 0) return null;
    if (prefix.some(isControlByte)) return null;

    // stream: true tolerates a multi-byte character cut in half by the prefix
    const text = new TextDecoder().decode(prefix, { stream: file.size > prefix.length });

    // Invalid UTF-8
    if (text.includes("\ufffd")) return null;
    // Markup, e.g. HTML or SVG
    if (text.trimStart().startsWith("<")) return null;

    return this.mime;
  }
}
