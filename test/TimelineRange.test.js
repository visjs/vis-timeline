import assert from "node:assert";

import jsdom_global from "jsdom-global";

import moment from "../lib/module/moment.js";
import { Validator } from "../lib/shared/Validator.js";
import { allOptions as graphOptions } from "../lib/timeline/optionsGraph2d.js";
import Range from "../lib/timeline/Range.js";
import TestSupport from "./TestSupport.js";

const internals = {};

describe("Timeline Range", () => {
  before(() => {
    internals.jsdom_global = jsdom_global();
  });

  after(() => {
    internals.jsdom_global();
  });

  it("should have start default before now", () => {
    const now = moment()
      .hours(0)
      .minutes(0)
      .seconds(0)
      .milliseconds(0)
      .valueOf();
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    assert(range.start < now, "Default start is before now");
  });

  it("should have end default after now", () => {
    const now = moment()
      .hours(0)
      .minutes(0)
      .seconds(0)
      .milliseconds(0)
      .valueOf();
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    assert(range.end > now, "Default end is after now");
  });

  it("should support custom start and end dates", () => {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.setRange(
      new Date(2017, 0, 26, 13, 26, 3, 320),
      new Date(2017, 3, 11, 0, 23, 35, 0),
      false,
      false,
      null,
    );
    assert.equal(
      range.start,
      new Date(2017, 0, 26, 13, 26, 3, 320).valueOf(),
      "start is as expected",
    );
    assert.equal(
      range.end,
      new Date(2017, 3, 11, 0, 23, 35, 0).valueOf(),
      "end is as expected",
    );
  });

  it("accepts horizontal wheel scrolling options on Graph2d", () => {
    assert.strictEqual(
      Validator.validate(
        { horizontalScroll: true, horizontalScrollInvert: true },
        graphOptions,
      ),
      false,
    );
  });

  it("only zooms a wheel event that is not reserved for horizontal panning", () => {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    // Use the center of a rolling range instead of a pointer position in jsdom.
    range.rolling = true;
    range._isInsideRange = () => true;
    let zooms = 0;
    range.zoom = () => zooms++;
    const wheel = (options = {}) =>
      range._onMouseWheel({ deltaY: -3, preventDefault() {}, ...options });

    wheel();
    assert.equal(zooms, 1, "default wheel zoom");
    range.setOptions({ horizontalScroll: true });
    wheel();
    assert.equal(zooms, 1, "plain wheel belongs to horizontal panning");
    range.setOptions({ zoomKey: "ctrlKey" });
    wheel();
    assert.equal(zooms, 1, "unmodified wheel still pans");
    wheel({ ctrlKey: true });
    assert.equal(zooms, 2, "explicit zoom modifier");
    range.setOptions({ zoomKey: "", preferZoom: true });
    wheel();
    assert.equal(zooms, 3, "Timeline's preferZoom still works");
  });

  it("should calculate milliseconds per pixel", () => {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    assert(
      range.getMillisecondsPerPixel() > 0,
      "positive value for milliseconds per pixel",
    );
  });

  it("should calculate 1 millisecond per pixel for simple range", () => {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.setRange(
      new Date(2017, 0, 26, 13, 26, 3, 320),
      new Date(2017, 0, 26, 13, 26, 4, 320),
      false,
      false,
      null,
    );
    assert.equal(
      range.getMillisecondsPerPixel(),
      1,
      "one second over 1000 pixels",
    );
  });
});
