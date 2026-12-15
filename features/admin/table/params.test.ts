import { describe, expect, it } from "vitest";

import { likePattern, pageCount, parseTableQuery } from "./params";

const config = {
  sorts: ["placed", "total"] as const,
  defaultSort: "placed" as const,
  defaultDir: "desc" as const,
};

describe("parseTableQuery", () => {
  it("falls back to defaults for missing or invalid values", () => {
    expect(parseTableQuery({ page: "-3", size: "7", sort: "drop table", dir: "sideways" }, config)).toEqual({
      page: 1,
      size: 20,
      sort: "placed",
      dir: "desc",
      q: "",
    });
  });

  it("reads valid values and normalizes the search", () => {
    expect(
      parseTableQuery({ page: "3", size: "50", sort: "total", dir: "asc", q: "  ana   cruz " }, config),
    ).toEqual({
      page: 3,
      size: 50,
      sort: "total",
      dir: "asc",
      q: "ana cruz",
    });
  });

  it("uses the first of repeated parameters", () => {
    expect(parseTableQuery({ sort: ["total", "placed"] }, config).sort).toBe("total");
  });
});

describe("likePattern", () => {
  it("escapes wildcards", () => {
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});

describe("pageCount", () => {
  it("is at least 1", () => {
    expect(pageCount(0, 20)).toBe(1);
    expect(pageCount(41, 20)).toBe(3);
  });
});
