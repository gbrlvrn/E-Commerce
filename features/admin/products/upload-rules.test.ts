import { describe, expect, it } from "vitest";

import { dimensionProblem, fileProblem, MAX_UPLOAD_BYTES } from "./upload-rules";

describe("upload rules", () => {
  it("accepts JPEG, PNG and WebP up to 4 MB", () => {
    expect(fileProblem({ name: "a.jpg", type: "image/jpeg", size: 1000 })).toBeNull();
    expect(fileProblem({ name: "a.webp", type: "image/webp", size: MAX_UPLOAD_BYTES })).toBeNull();
    expect(fileProblem({ name: "a.gif", type: "image/gif", size: 1000 })).toMatch(/isn’t a JPEG/);
    expect(fileProblem({ name: "a.svg", type: "image/svg+xml", size: 1000 })).toMatch(/isn’t a JPEG/);
    expect(fileProblem({ name: "a.png", type: "image/png", size: MAX_UPLOAD_BYTES + 1 })).toMatch(
      /at most 4 MB/,
    );
    expect(fileProblem({ name: "a.png", type: "image/png", size: 0 })).toMatch(/empty/);
  });

  it("needs both sides at least 800px", () => {
    expect(dimensionProblem("a.jpg", 800, 1200)).toBeNull();
    expect(dimensionProblem("a.jpg", 1200, 799)).toMatch(/1200×799px/);
  });
});
