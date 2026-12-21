import * as v from "valibot";
import { UUID } from "../../../uuid.vo";

export const HistoryId = v.pipe(UUID, v.brand("HistoryId"));

export type HistoryIdType = v.InferOutput<typeof HistoryId>;
