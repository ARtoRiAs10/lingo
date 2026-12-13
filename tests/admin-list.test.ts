import { describe, it, expect } from "vitest";
import {
  parseSimpleRestParams,
  contentRangeHeader,
  buildFilterWhere,
  orderByColumn,
} from "@/lib/admin-list";
import { courses } from "@/db/schema";

describe("simple-rest list params (react-admin)", () => {
  it("parses range/sort/order/filters with safe defaults", () => {
    const p = parseSimpleRestParams(
      new URLSearchParams(
        "_start=10&_end=30&_sort=title&_order=DESC&_filters=%7B%22category%22%3A%22Popular%22%7D",
      ),
    );
    expect(p).toMatchObject({
      start: 10,
      end: 30,
      sort: "title",
      order: "DESC",
      filters: { category: "Popular" },
    });
    expect(parseSimpleRestParams(new URLSearchParams(""))).toMatchObject({
      start: 0,
      end: 25,
      order: "ASC",
      filters: {},
    });
    expect(parseSimpleRestParams(new URLSearchParams("_start=5&_end=5")).end).toBe(30); // end<=start falls back to page of 25
    expect(parseSimpleRestParams(new URLSearchParams("_filters=not-json")).filters).toEqual({});
  });
  it("builds Content-Range headers react-admin expects", () => {
    expect(contentRangeHeader("courses", 0, 25, 27)).toBe("courses 0-24/27");
    expect(contentRangeHeader("courses", 25, 50, 27)).toBe("courses 25-26/27");
    expect(contentRangeHeader("courses", 0, 25, 0)).toBe("courses 0-0/0");
  });
  it("filters only known columns and coerces numeric values", () => {
    expect(buildFilterWhere(courses, { category: "Popular" })).toBeDefined();
    expect(buildFilterWhere(courses, { popularityRank: "3" })).toBeDefined();
    expect(buildFilterWhere(courses, { popularityRank: "abc" })).toBeUndefined();
    expect(buildFilterWhere(courses, { nope: "x" })).toBeUndefined();
    expect(buildFilterWhere(courses, {})).toBeUndefined();
  });
  it("orderByColumn falls back to id for unknown sort fields", () => {
    expect(orderByColumn(courses, "title", "DESC")).toBeDefined();
    expect(orderByColumn(courses, "drop_table", "ASC")).toBeDefined();
    expect(orderByColumn(courses, undefined, "ASC")).toBeDefined();
  });
});
