import assert from "node:assert";

import DataScale from "../lib/timeline/component/DataScale.js";

describe("DataScale", () => {
  function checkAlignedFollower(left, right) {
    const height = 300;
    const master = new DataScale(...left, true, true, height, 15);
    const follower = new DataScale(...right, true, true, height, 15);

    follower.followScale(master);

    assert(follower.convertValue(right[0]) <= height);
    assert(follower.convertValue(right[1]) >= 0);

    const majorPositions = master.getLines().filter((line) => line.major);
    for (const { y } of follower.getLines().filter((line) => line.major)) {
      assert(majorPositions.some((line) => Math.abs(line.y - y) < 0.00001));
    }
  }

  it("keeps the upper bound of an automatic following axis visible", () => {
    checkAlignedFollower([8.8, 10.2], [2, 17]);
  });

  it("keeps the lower bound of an automatic following axis visible", () => {
    checkAlignedFollower([7.4, 8.5], [-20, 19]);
  });

  it("keeps the independent scale if no aligned scale fits", () => {
    const height = 488;
    const master = new DataScale(4.13, 4.43, true, true, height, 15);
    const follower = new DataScale(51, 97, true, true, height, 15);
    const range = [follower.screenToValue(height), follower.screenToValue(0)];
    const lines = follower.getLines();

    follower.followScale(master);

    assert.deepEqual(
      [follower.screenToValue(height), follower.screenToValue(0)],
      range,
    );
    assert.deepEqual(follower.getLines(), lines);
  });

  it("still aligns zeros when enabled", () => {
    const master = new DataScale(-10, 10, true, true, 300, 15, true);
    const follower = new DataScale(-20, 20, true, true, 300, 15, true);

    follower.followScale(master);

    assert.equal(follower.convertValue(0), master.convertValue(0));
  });

  describe("getLines()", () => {
    const getLines = (...args) =>
      new DataScale(...args)
        .getLines()
        .map(({ major, val }) => (major ? `${val} major` : val));

    it("shows zero as zero with fractional steps", () => {
      assert.deepEqual(getLines(-0.2, 0.1, true, true, 300, 18), [
        "0.0000 major",
      ]);
    });

    it("marks all the major lines with fractional steps", () => {
      assert.deepEqual(getLines(-1.6, -1.4, true, true, 200, 18), [
        "-1.6000 major",
        "-1.5500",
        "-1.5000",
        "-1.4500",
        "-1.4000 major",
      ]);
    });

    it("skips the lines at the bottom and at the top", () => {
      assert.deepEqual(getLines(0, 10, false, false, 200, 18), [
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

    it("has lines for very small ranges", () => {
      assert.deepEqual(getLines(0, 0.00001, false, false, 200, 18), [
        "0.0000025000",
        "0.0000050000",
        "0.0000075000",
      ]);
    });
  });
});
