import assert from "node:assert";

import jsdom_global from "jsdom-global";
import { Validator } from "vis-util/esnext";

import moment from "../lib/module/moment.js";
import TimeAxis from "../lib/timeline/component/TimeAxis.js";
import { allOptions as graph2dOptions } from "../lib/timeline/optionsGraph2d.js";
import { allOptions as timelineOptions } from "../lib/timeline/optionsTimeline.js";
import util from "../lib/util.js";

describe("TimeAxis", () => {
  function createBody(start, end, width) {
    const scale = width / (end - start);
    return {
      dom: {
        bottom: document.createElement("div"),
        backgroundVertical: document.createElement("div"),
      },
      domProps: { root: { height: 100 }, top: { height: 0 } },
      range: { start, end },
      util: {
        toTime: (x) => new Date(start + x / scale),
        toScreen: (date) => (date.valueOf() - start) * scale,
      },
      hiddenDates: [],
      xss: util.xss,
    };
  }

  it("should draw year ticks when adjacent ticks exceed the Date range", () => {
    const cleanup = jsdom_global();
    try {
      function labels(firstYear, lastYear, width) {
        const start = new Date(firstYear, 0, 1).valueOf();
        const end = new Date(lastYear, 0, 1).valueOf();
        const axis = new TimeAxis(createBody(start, end, width));
        axis.redraw();
        return axis.dom.minorTexts.map((label) => label.textContent);
      }

      assert.deepStrictEqual(labels(-265000, 265000, 560), [
        "-200000",
        "-100000",
        "0000",
        "100000",
        "200000",
      ]);
      assert.deepStrictEqual(labels(250000, 265000, 100), ["250000"]);
    } finally {
      cleanup();
    }
  });

  it("should style the left major label when no year tick is in range", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(-270000, 0, 1).valueOf();
      const end = new Date(-255000, 0, 1).valueOf();
      const axis = new TimeAxis(createBody(start, end, 100));

      axis.redraw();

      assert.strictEqual(axis.dom.minorTexts.length, 0);
      const [left] = axis.dom.majorTexts;
      assert.ok(left.classList.contains("vis-year-270000"), left.className);
      assert.ok(left.classList.contains("vis-odd"), left.className);
    } finally {
      cleanup();
    }
  });

  it("should style the leftmost hourly major label for its own date", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(2017, 3, 7, 9, 30).valueOf();
      const end = new Date(2017, 3, 9, 20).valueOf();
      const body = createBody(start, end, 800);
      const axis = new TimeAxis(body, {
        timeAxis: { scale: "hour", step: 4 },
        moment: (date) => moment(date).locale("fr"),
        format: { majorLabels: { hour: "dddd" } },
      });

      axis.redraw();

      const labels = [...body.dom.bottom.querySelectorAll(".vis-major")];
      const heading = labels.find(
        (label) => label.firstChild.innerHTML === "vendredi",
      );
      assert.ok(heading);
      assert.ok(heading.classList.contains("vis-friday"), heading.className);
      assert.ok(!heading.classList.contains("vis-sunday"), heading.className);
      assert.ok(heading.classList.contains("vis-h8-h12"), heading.className);
      assert.ok(heading.classList.contains("vis-even"), heading.className);
      assert.ok(!heading.classList.contains("vis-h9-h13"), heading.className);
      assert.ok(!heading.classList.contains("vis-odd"), heading.className);
    } finally {
      cleanup();
    }
  });

  it("should apply custom class names starting from a cutoff date to labels and grid lines", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(2025, 6, 28).valueOf();
      const end = new Date(2025, 7, 4).valueOf();
      const cutoff = new Date(2025, 6, 31);
      const calls = [];
      const body = createBody(start, end, 800);
      const axis = new TimeAxis(body, {
        timeAxis: {
          scale: "day",
          step: 1,
          className: (date, scale, step) => {
            calls.push({ date, scale, step });
            assert.ok(date instanceof Date);
            const isAfter = date >= cutoff;
            // Mutating the passed Date must not affect TimeStep iteration.
            date.setFullYear(1999);
            return isAfter ? "  period-after  highlighted  " : "";
          },
        },
      });

      axis.redraw();

      assert.ok(calls.length > 0);
      assert.ok(calls.every((call) => call.scale === "day" && call.step === 1));

      const minorLabels = [
        ...body.dom.bottom.querySelectorAll(".vis-minor:not(.vis-measure)"),
      ];
      const july30 = minorLabels.find((label) => label.innerHTML === "30");
      const july31 = minorLabels.find((label) => label.innerHTML === "31");
      const aug1 = minorLabels.find((label) => label.innerHTML === "1");

      assert.ok(july30 && july31 && aug1);
      assert.ok(!july30.classList.contains("period-after"), july30.className);
      assert.strictEqual(july30.className, july30.className.trim());
      assert.ok(july31.classList.contains("period-after"), july31.className);
      assert.ok(july31.classList.contains("highlighted"), july31.className);
      assert.ok(aug1.classList.contains("period-after"), aug1.className);

      const majorLabels = [
        ...body.dom.bottom.querySelectorAll(".vis-major:not(.vis-measure)"),
      ];
      const julyMajor = majorLabels.find((label) =>
        label.firstChild.innerHTML.includes("July"),
      );
      const augustMajor = majorLabels.find((label) =>
        label.firstChild.innerHTML.includes("August"),
      );
      assert.ok(julyMajor && augustMajor);
      assert.ok(
        !julyMajor.classList.contains("period-after"),
        julyMajor.className,
      );
      assert.ok(
        augustMajor.classList.contains("period-after"),
        augustMajor.className,
      );

      const gridLines = [
        ...body.dom.backgroundVertical.querySelectorAll(".vis-grid"),
      ];
      const afterGridLines = gridLines.filter((line) =>
        line.classList.contains("period-after"),
      );
      const beforeGridLines = gridLines.filter(
        (line) => !line.classList.contains("period-after"),
      );
      assert.ok(afterGridLines.length > 0);
      assert.ok(beforeGridLines.length > 0);
    } finally {
      cleanup();
    }
  });

  it("should apply custom classes starting with vis-h to the leftmost major label", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(2025, 6, 15, 6, 0).valueOf();
      const end = new Date(2025, 6, 17, 12, 0).valueOf();
      const cutoff = new Date(2025, 6, 15, 0, 0);
      const body = createBody(start, end, 800);
      const axis = new TimeAxis(body, {
        timeAxis: {
          scale: "hour",
          step: 4,
          className: (date) => (date >= cutoff ? "vis-highlight" : null),
        },
      });

      axis.redraw();

      const majorLabels = [
        ...body.dom.bottom.querySelectorAll(".vis-major:not(.vis-measure)"),
      ];
      assert.ok(majorLabels.length > 0);
      for (const label of majorLabels) {
        assert.ok(
          label.classList.contains("vis-highlight"),
          `Expected vis-highlight on major label: ${label.className}`,
        );
      }
    } finally {
      cleanup();
    }
  });

  it("should ignore null, undefined, and whitespace returns and allow updating via setOptions", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(2025, 6, 10).valueOf();
      const end = new Date(2025, 6, 14).valueOf();
      const body = createBody(start, end, 800);
      const axis = new TimeAxis(body, {
        timeAxis: {
          scale: "day",
          step: 1,
          className: (date) => {
            if (date.getDate() === 11) return null;
            if (date.getDate() === 12) return undefined;
            if (date.getDate() === 13) return "   ";
            return "custom-day";
          },
        },
      });

      axis.redraw();

      const minorLabels = [
        ...body.dom.bottom.querySelectorAll(".vis-minor:not(.vis-measure)"),
      ];
      for (const label of minorLabels) {
        assert.ok(!label.className.includes("null"), label.className);
        assert.ok(!label.className.includes("undefined"), label.className);
        assert.strictEqual(label.className, label.className.trim());
      }
      const day10 = minorLabels.find((label) => label.innerHTML === "10");
      const day11 = minorLabels.find((label) => label.innerHTML === "11");
      assert.ok(day10.classList.contains("custom-day"), day10.className);
      assert.ok(!day11.classList.contains("custom-day"), day11.className);

      axis.setOptions({ timeAxis: { scale: "day", step: 1, className: null } });
      axis.redraw();

      const updatedLabels = [
        ...body.dom.bottom.querySelectorAll(".vis-minor:not(.vis-measure)"),
      ];
      assert.ok(
        updatedLabels.every((label) => !label.classList.contains("custom-day")),
      );
    } finally {
      cleanup();
    }
  });

  it("should pass option validation for Timeline and Graph2d", () => {
    const validFn = {
      timeAxis: {
        className: (date) => (date.getTime() > 0 ? "custom" : ""),
      },
    };
    const validNull = { timeAxis: { className: null } };

    assert.strictEqual(Validator.validate(validFn, timelineOptions), false);
    assert.strictEqual(Validator.validate(validNull, timelineOptions), false);
    assert.strictEqual(Validator.validate(validFn, graph2dOptions), false);
    assert.strictEqual(Validator.validate(validNull, graph2dOptions), false);
  });
});
