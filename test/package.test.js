import { describe, it } from "vitest";

import { inspectNpmPack } from "vis-dev-utils";

describe("Package", function () {
  it(
    "Exported files",
    function ({ expect }) {
      expect(inspectNpmPack()).toMatchSnapshot();
    },
    5 * 60 * 1000,
  );
});
