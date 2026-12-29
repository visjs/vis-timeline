import { afterEach, beforeEach, describe, it } from "vitest";

import DataAxis from "../lib/timeline/component/DataAxis.js";

const internals = {};

describe("DataAxis", function () {
  beforeEach(function () {
    document.body.innerHTML = "<svg id='svg'></svg>";
    internals.svg = internals.container = document.getElementById("svg");
    internals.body = {
      functions: {},
      emitter: {
        on: () => {},
      },
    };
  });

  afterEach(function () {
    document.body.innerHTML = "";
    internals.svg.remove();
    internals.svg = undefined;
  });

  it("should work", function () {
    new DataAxis(internals.body, {}, internals.svg, {});
  });

  describe("screenToValue", function () {
    it("can called be without an explicit redraw", function ({ expect }) {
      const dataAxis = new DataAxis(internals.body, {}, internals.svg, {});
      expect(isNaN(dataAxis.screenToValue(77))).toBe(true);
    });
  });

  describe("convertValue", function () {
    it("can called be without an explicit redraw", function ({ expect }) {
      const dataAxis = new DataAxis(internals.body, {}, internals.svg, {});
      expect(isNaN(dataAxis.convertValue(77))).toBe(true);
    });
  });
});
