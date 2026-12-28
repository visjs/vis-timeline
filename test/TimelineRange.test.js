import { describe, it } from "vitest";

import moment from "../lib/module/moment.js";
import Range from "../lib/timeline/Range.js";
import TestSupport from "./TestSupport.js";

describe("Timeline Range", function () {
  it("should have start default before now", function ({ expect }) {
    const now = moment()
      .hours(0)
      .minutes(0)
      .seconds(0)
      .milliseconds(0)
      .valueOf();
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    expect(range.start < now, "Default start is before now").toBe(true);
  });

  it("should have end default after now", function ({ expect }) {
    const now = moment()
      .hours(0)
      .minutes(0)
      .seconds(0)
      .milliseconds(0)
      .valueOf();
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    expect(range.end > now, "Default end is after now").toBe(true);
  });

  it("should support custom start and end dates", function ({ expect }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.setRange(
      new Date(2017, 0, 26, 13, 26, 3, 320),
      new Date(2017, 3, 11, 0, 23, 35, 0),
      false,
      false,
      null,
    );
    expect(range.start, "start is as expected").toBe(
      new Date(2017, 0, 26, 13, 26, 3, 320).valueOf(),
    );
    expect(range.end, "end is as expected").toBe(
      new Date(2017, 3, 11, 0, 23, 35, 0).valueOf(),
    );
  });

  it("should calculate milliseconds per pixel", function ({ expect }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    expect(
      range.getMillisecondsPerPixel() > 0,
      "positive value for milliseconds per pixel",
    ).toBe(true);
  });

  it("should calculate 1 millisecond per pixel for simple range", function ({
    expect,
  }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.setRange(
      new Date(2017, 0, 26, 13, 26, 3, 320),
      new Date(2017, 0, 26, 13, 26, 4, 320),
      false,
      false,
      null,
    );
    expect(range.getMillisecondsPerPixel(), "one second over 1000 pixels").toBe(
      1,
    );
  });
});
