import { beforeEach, describe, it } from "vitest";

import LineGraph from "../lib/timeline/component/LineGraph.js";

describe("LineGraph", function () {
  describe("_updateYAxis", function () {
    let graph;

    beforeEach(function () {
      const createAxis = () => ({
        width: 30,
        range: null,
        setRange(min, max) {
          this.range = [min, max];
        },
        redraw: () => false,
      });
      graph = Object.create(LineGraph.prototype);
      graph.groups = {};
      graph.yAxisLeft = createAxis();
      graph.yAxisRight = createAxis();
      graph._toggleAxisVisiblity = (used, axis) => {
        axis.used = used;
        return false;
      };
    });

    it("handles empty groups", function ({ expect }) {
      expect(graph._updateYAxis([], {})).toBe(false);
      expect(graph.yAxisLeft.used).toBe(false);
      expect(graph.yAxisRight.used).toBe(false);
    });

    it.for(["left", "right"])(
      "sets the range of the %s axis",
      function (orientation, { expect }) {
        graph.groups.series = { options: { yAxisOrientation: orientation } };
        const ranges = {
          series: { min: -5, max: 25, yAxisOrientation: orientation },
        };
        expect(graph._updateYAxis(["series"], ranges)).toBe(false);
        const axis =
          orientation === "left" ? graph.yAxisLeft : graph.yAxisRight;
        expect(axis.range).toStrictEqual([-5, 25]);
        expect(axis.used).toBe(true);
      },
    );

    it("combines ranges independently for both axes", function ({ expect }) {
      const ranges = {
        first: { min: -5, max: 25, yAxisOrientation: "left" },
        second: { min: -10, max: 15, yAxisOrientation: "left" },
        third: { min: 100, max: 500, yAxisOrientation: "right" },
      };
      graph._updateYAxis(Object.keys(ranges), ranges);
      expect(graph.yAxisLeft.range).toStrictEqual([-10, 25]);
      expect(graph.yAxisRight.range).toStrictEqual([100, 500]);
      expect(graph.yAxisLeft.drawIcons).toBe(true);
      expect(graph.yAxisRight.drawIcons).toBe(true);
    });

    it("ignores missing and excluded ranges", function ({ expect }) {
      const ranges = {
        included: { min: 1, max: 5, yAxisOrientation: "left" },
        ignored: { min: -100, max: 100, ignore: true },
      };
      graph._updateYAxis(["missing", "included", "ignored"], ranges);
      expect(graph.yAxisLeft.range).toStrictEqual([1, 5]);
      expect(graph.yAxisRight.used).toBe(false);
    });

    it("keeps the axis in use for groups without points", function ({
      expect,
    }) {
      graph.groups.series = { options: { yAxisOrientation: "right" } };
      graph._updateYAxis(["series"], {});
      expect(graph.yAxisLeft.used).toBe(false);
      expect(graph.yAxisRight.used).toBe(true);
    });

    it("removes temporary stacked groups after updating the ranges", function ({
      expect,
    }) {
      const groups = [
        "series",
        "__barStackLeft",
        "__barStackRight",
        "__lineStackLeft",
        "__lineStackRight",
      ];
      const ranges = {
        __barStackLeft: { min: -20, max: 60, yAxisOrientation: "left" },
        __lineStackRight: { min: 100, max: 800, yAxisOrientation: "right" },
      };
      graph._updateYAxis(groups, ranges);
      expect(groups).toStrictEqual(["series"]);
      expect(graph.yAxisLeft.range).toStrictEqual([-20, 60]);
      expect(graph.yAxisRight.range).toStrictEqual([100, 800]);
    });
  });
});
