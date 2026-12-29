import { describe, it } from "vitest";
import { Validator } from "vis-util/esnext";

import moment from "../lib/module/moment.js";
import TimeAxis from "../lib/timeline/component/TimeAxis.js";
import { allOptions as graph2dOptions } from "../lib/timeline/optionsGraph2d.js";
import { allOptions as timelineOptions } from "../lib/timeline/optionsTimeline.js";
import util from "../lib/util.js";

describe("TimeAxis", function () {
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

  it("should draw year ticks when adjacent ticks exceed the Date range", function ({
    expect,
  }) {
    function labels(firstYear, lastYear, width) {
      const start = new Date(firstYear, 0, 1).valueOf();
      const end = new Date(lastYear, 0, 1).valueOf();
      const axis = new TimeAxis(createBody(start, end, width));
      axis.redraw();
      return axis.dom.minorTexts.map((label) => label.textContent);
    }

    expect(labels(-265000, 265000, 560)).toStrictEqual([
      "-200000",
      "-100000",
      "0000",
      "100000",
      "200000",
    ]);
    expect(labels(250000, 265000, 100)).toStrictEqual(["250000"]);
  });

  it("should style the left major label when no year tick is in range", function ({
    expect,
  }) {
    const start = new Date(-270000, 0, 1).valueOf();
    const end = new Date(-255000, 0, 1).valueOf();
    const axis = new TimeAxis(createBody(start, end, 100));

    axis.redraw();

    expect(axis.dom.minorTexts.length).toBe(0);
    const [left] = axis.dom.majorTexts;
    expect(left.classList.contains("vis-year-270000"), left.className).toBe(
      true,
    );
    expect(left.classList.contains("vis-odd"), left.className).toBe(true);
  });

  it("should style the leftmost hourly major label for its own date", function ({
    expect,
  }) {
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
    expect(heading).toBeTruthy();
    expect(heading.classList.contains("vis-friday"), heading.className).toBe(
      true,
    );
    expect(heading.classList.contains("vis-sunday"), heading.className).toBe(
      false,
    );
    expect(heading.classList.contains("vis-h8-h12"), heading.className).toBe(
      true,
    );
    expect(heading.classList.contains("vis-even"), heading.className).toBe(
      true,
    );
    expect(heading.classList.contains("vis-h9-h13"), heading.className).toBe(
      false,
    );
    expect(heading.classList.contains("vis-odd"), heading.className).toBe(
      false,
    );
  });

  it("should apply custom class names starting from a cutoff date to labels and grid lines", function ({
    expect,
  }) {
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
          expect(date instanceof Date).toBe(true);
          const isAfter = date >= cutoff;
          // Mutating the passed Date must not affect TimeStep iteration.
          date.setFullYear(1999);
          return isAfter ? "  period-after  highlighted  " : "";
        },
      },
    });

    axis.redraw();

    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((call) => call.scale === "day" && call.step === 1)).toBe(
      true,
    );

    const minorLabels = [
      ...body.dom.bottom.querySelectorAll(".vis-minor:not(.vis-measure)"),
    ];
    const july30 = minorLabels.find((label) => label.innerHTML === "30");
    const july31 = minorLabels.find((label) => label.innerHTML === "31");
    const aug1 = minorLabels.find((label) => label.innerHTML === "1");

    expect(july30).toBeTruthy();
    expect(july31).toBeTruthy();
    expect(aug1).toBeTruthy();
    expect(july30.classList.contains("period-after"), july30.className).toBe(
      false,
    );
    expect(july30.className).toBe(july30.className.trim());
    expect(july31.classList.contains("period-after"), july31.className).toBe(
      true,
    );
    expect(july31.classList.contains("highlighted"), july31.className).toBe(
      true,
    );
    expect(aug1.classList.contains("period-after"), aug1.className).toBe(true);

    const majorLabels = [
      ...body.dom.bottom.querySelectorAll(".vis-major:not(.vis-measure)"),
    ];
    const julyMajor = majorLabels.find((label) =>
      label.firstChild.innerHTML.includes("July"),
    );
    const augustMajor = majorLabels.find((label) =>
      label.firstChild.innerHTML.includes("August"),
    );
    expect(julyMajor).toBeTruthy();
    expect(augustMajor).toBeTruthy();
    expect(
      julyMajor.classList.contains("period-after"),
      julyMajor.className,
    ).toBe(false);
    expect(
      augustMajor.classList.contains("period-after"),
      augustMajor.className,
    ).toBe(true);

    const gridLines = [
      ...body.dom.backgroundVertical.querySelectorAll(".vis-grid"),
    ];
    const afterGridLines = gridLines.filter((line) =>
      line.classList.contains("period-after"),
    );
    const beforeGridLines = gridLines.filter(
      (line) => !line.classList.contains("period-after"),
    );
    expect(afterGridLines.length).toBeGreaterThan(0);
    expect(beforeGridLines.length).toBeGreaterThan(0);
  });

  it("should apply custom classes starting with vis-h to the leftmost major label", function ({
    expect,
  }) {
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
    expect(majorLabels.length).toBeGreaterThan(0);
    for (const label of majorLabels) {
      expect(
        label.classList.contains("vis-highlight"),
        `Expected vis-highlight on major label: ${label.className}`,
      ).toBe(true);
    }
  });

  it("should ignore null, undefined, and whitespace returns and allow updating via setOptions", function ({
    expect,
  }) {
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
      expect(label.className.includes("null"), label.className).toBe(false);
      expect(label.className.includes("undefined"), label.className).toBe(
        false,
      );
      expect(label.className).toBe(label.className.trim());
    }
    const day10 = minorLabels.find((label) => label.innerHTML === "10");
    const day11 = minorLabels.find((label) => label.innerHTML === "11");
    expect(day10.classList.contains("custom-day"), day10.className).toBe(true);
    expect(day11.classList.contains("custom-day"), day11.className).toBe(false);

    axis.setOptions({ timeAxis: { scale: "day", step: 1, className: null } });
    axis.redraw();

    const updatedLabels = [
      ...body.dom.bottom.querySelectorAll(".vis-minor:not(.vis-measure)"),
    ];
    expect(
      updatedLabels.every((label) => !label.classList.contains("custom-day")),
    ).toBe(true);
  });

  it("should pass option validation for Timeline and Graph2d", function ({
    expect,
  }) {
    const validFn = {
      timeAxis: {
        className: (date) => (date.getTime() > 0 ? "custom" : ""),
      },
    };
    const validNull = { timeAxis: { className: null } };

    expect(Validator.validate(validFn, timelineOptions)).toBe(false);
    expect(Validator.validate(validNull, timelineOptions)).toBe(false);
    expect(Validator.validate(validFn, graph2dOptions)).toBe(false);
    expect(Validator.validate(validNull, graph2dOptions)).toBe(false);
  });
});
