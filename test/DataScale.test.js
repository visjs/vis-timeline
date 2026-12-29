import { describe, it } from "vitest";

import DataScale from "../lib/timeline/component/DataScale.js";

describe("DataScale", function () {
  function checkAlignedFollower(expect, left, right) {
    const height = 300;
    const master = new DataScale(...left, true, true, height, 15);
    const follower = new DataScale(...right, true, true, height, 15);

    follower.followScale(master);

    expect(follower.convertValue(right[0])).toBeLessThanOrEqual(height);
    expect(follower.convertValue(right[1])).toBeGreaterThanOrEqual(0);

    const majorPositions = master.getLines().filter((line) => line.major);
    for (const { y } of follower.getLines().filter((line) => line.major)) {
      expect(
        majorPositions.some((line) => Math.abs(line.y - y) < 0.00001),
      ).toBe(true);
    }
  }

  it("keeps the upper bound of an automatic following axis visible", function ({
    expect,
  }) {
    checkAlignedFollower(expect, [8.8, 10.2], [2, 17]);
  });

  it("keeps the lower bound of an automatic following axis visible", function ({
    expect,
  }) {
    checkAlignedFollower(expect, [7.4, 8.5], [-20, 19]);
  });

  it("keeps the independent scale if no aligned scale fits", function ({
    expect,
  }) {
    const height = 488;
    const master = new DataScale(4.13, 4.43, true, true, height, 15);
    const follower = new DataScale(51, 97, true, true, height, 15);
    const range = [follower.screenToValue(height), follower.screenToValue(0)];
    const lines = follower.getLines();

    follower.followScale(master);

    expect([
      follower.screenToValue(height),
      follower.screenToValue(0),
    ]).toStrictEqual(range);
    expect(follower.getLines()).toStrictEqual(lines);
  });

  it("still aligns zeros when enabled", function ({ expect }) {
    const master = new DataScale(-10, 10, true, true, 300, 15, true);
    const follower = new DataScale(-20, 20, true, true, 300, 15, true);

    follower.followScale(master);

    expect(follower.convertValue(0)).toBe(master.convertValue(0));
  });

  describe("getLines()", function () {
    const getLines = (...args) =>
      new DataScale(...args)
        .getLines()
        .map(({ major, val }) => (major ? `${val} major` : val));

    it("shows zero as zero with fractional steps", function ({ expect }) {
      expect(getLines(-0.2, 0.1, true, true, 300, 18)).toStrictEqual([
        "0.0000 major",
      ]);
    });

    it("marks all the major lines with fractional steps", function ({
      expect,
    }) {
      expect(getLines(-1.6, -1.4, true, true, 200, 18)).toStrictEqual([
        "-1.6000 major",
        "-1.5500",
        "-1.5000",
        "-1.4500",
        "-1.4000 major",
      ]);
    });

    it("skips the lines at the bottom and at the top", function ({ expect }) {
      expect(getLines(0, 10, false, false, 200, 18)).toStrictEqual([
        "1.0000",
        "2.0000",
        "3.0000",
        "4.0000",
        "5.0000 major",
        "6.0000",
        "7.0000",
        "8.0000",
        "9.0000",
      ]);
    });

    it("has lines for very small ranges", function ({ expect }) {
      expect(getLines(0, 0.00001, false, false, 200, 18)).toStrictEqual([
        "0.0000025000",
        "0.0000050000",
        "0.0000075000",
      ]);
    });
  });
});
