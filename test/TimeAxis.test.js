import assert from "node:assert";

import jsdom_global from "jsdom-global";

import moment from "../lib/module/moment.js";
import TimeAxis from "../lib/timeline/component/TimeAxis.js";

describe("TimeAxis", () => {
  function createBody(from, to) {
    const start = from.valueOf();
    const end = to.valueOf();
    const scale = 800 / (end - start);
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
    };
  }

  it("should style the leftmost hourly major label for its own date", () => {
    const cleanup = jsdom_global();
    try {
      const body = createBody(
        new Date(2017, 3, 7, 9, 30),
        new Date(2017, 3, 9, 20),
      );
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

  it("keeps the sign with negative years in both Arabic month headings", () => {
    const cleanup = jsdom_global();
    try {
      const body = createBody(new Date(-44, 0, 25), new Date(-44, 1, 7));
      const axis = new TimeAxis(body, {
        timeAxis: { scale: "day", step: 1 },
        moment: (date) => moment(date).locale("ar"),
        format: { majorLabels: { day: "MMMM Y" } },
      });
      axis.redraw();

      const labels = axis.dom.majorTexts;
      assert.equal(labels.length, 2);
      for (const label of labels) {
        assert.equal(
          label.querySelector('bdi[dir="ltr"]')?.textContent,
          "-٠٠٤٤",
        );
        assert.match(label.textContent, /^(يناير|فبراير) -٠٠٤٤$/);
      }
    } finally {
      cleanup();
    }
  });

  it("isolates only negative year ticks and leaves label callbacks alone", () => {
    const cleanup = jsdom_global();
    try {
      const body = createBody(moment([-2, 0, 1]), moment([2, 0, 1]));
      const axis = new TimeAxis(body, {
        rtl: true,
        moment: (date) => moment(date).locale("en"),
        timeAxis: { scale: "year", step: 1 },
      });
      axis.redraw();

      const first = axis.dom.minorTexts[0];
      assert.equal(first.querySelector('bdi[dir="ltr"]')?.textContent, "-0002");
      assert.equal(axis.dom.minorTexts[2].textContent, "0000");
      assert.equal(axis.dom.minorTexts[2].querySelector("bdi"), null);
      assert.equal(axis.dom.minorTexts[3].innerHTML, "0001");

      axis.setOptions({
        rtl: false,
        format: { minorLabels: { year: "YYYY-MM-DD" } },
      });
      axis.redraw();
      assert.strictEqual(axis.dom.minorTexts[0], first);
      assert.equal(first.innerHTML, "-0002-01-01");

      axis.setOptions({ format: { minorLabels: () => "custom -0002" } });
      axis.redraw();
      assert.equal(axis.dom.minorTexts[0].innerHTML, "custom -0002");
    } finally {
      cleanup();
    }
  });
});
