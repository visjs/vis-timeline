import assert from "node:assert";

import jsdom_global from "jsdom-global";

import moment from "../lib/module/moment.js";
import TimeAxis from "../lib/timeline/component/TimeAxis.js";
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
});
