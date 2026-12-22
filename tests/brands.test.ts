import { describe, expect, test } from "bun:test";
import * as bg from "../src";

const { HistoryCreatedAt: _alias, ...HistoryVO } = bg.History.VO;

const brands = Object.entries({ ...bg, ...HistoryVO }).flatMap(([name, value]) =>
  value instanceof Object && "pipe" in value
    ? value.pipe.filter((action) => action.type === "brand").map((action) => [name, action.name])
    : [],
);

describe("brands", () => {
  test.each(brands)("%s", (name, brand) => {
    expect(brand).toEqual(name);
  });
});
