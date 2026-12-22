import type { CsvStringifierPort } from "./csv-stringifier.port";
import type { CsvColumnType, CsvRowType } from "./csv.types";

export class CsvStringifierNoopAdapter implements CsvStringifierPort {
  async process(_columns: ReadonlyArray<CsvColumnType>, _data: ReadonlyArray<CsvRowType>): Promise<string> {
    return "";
  }
}
