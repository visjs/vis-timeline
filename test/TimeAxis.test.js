import assert from "node:assert";

import jsdom_global from "jsdom-global";

import moment from "../lib/module/moment.js";
import TimeAxis from "../lib/timeline/component/TimeAxis.js";
import util from "../lib/util.js";

describe("TimeAxis", () => {
  it("should style the leftmost hourly major label for its own date", () => {
    const cleanup = jsdom_global();
    try {
      const start = new Date(2017, 3, 7, 9, 30).valueOf();
      const end = new Date(2017, 3, 9, 20).valueOf();
      const scale = 800 / (end - start);
      const body = {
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
