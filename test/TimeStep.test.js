import assert from "node:assert";

import jsdom_global from "jsdom-global";

import moment from "../lib/module/moment.js";
import TimeStep from "../lib/timeline/TimeStep.js";

const internals = {};

describe("TimeStep", () => {
  before(() => {
    internals.jsdom_global = jsdom_global();
  });

  after(() => {
    internals.jsdom_global();
  });

  for (const step of [250, 350, 1500, 3500]) {
    it(`should preserve explicit ${step} millisecond steps across seconds`, () => {
      const start = new Date("2026-01-01T00:00:00.000Z");
      const timestep = new TimeStep(start, new Date(start.valueOf() + 60000));
      timestep.setScale({ scale: "millisecond", step });
      timestep.start();

      for (let i = 0; i < 8; i++) {
        const previous = timestep.getCurrent().valueOf();
        timestep.next();
        assert.equal(timestep.getCurrent().valueOf() - previous, step);
      }
    });
  }

  for (const step of [1, 5, 10, 50, 100, 200]) {
    it(`should preserve automatic ${step} millisecond steps across seconds`, () => {
      const start = new Date("2026-01-01T00:00:00.000Z");
      const timestep = new TimeStep(
        start,
        new Date(start.valueOf() + 60000),
        step / 2,
      );
      assert.equal(timestep.autoScale, true);
      assert.equal(timestep.scale, "millisecond");
      assert.equal(timestep.step, step);
      timestep.start();

      for (let i = 0; i <= 1000 / step; i++) {
        const previous = timestep.getCurrent().valueOf();
        timestep.next();
        assert.equal(timestep.getCurrent().valueOf() - previous, step);
      }
    });
  }

  it("should work with just start and end dates", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    assert.equal(
      timestep.autoScale,
      true,
      "should autoscale if scale not specified",
    );
    assert.equal(
      timestep.scale,
      "day",
      "should default to day scale if scale not specified",
    );
    assert.equal(
      timestep.step,
      1,
      "should default to 1 day step if scale not specified",
    );
  });

  it("should work with specified scale (just under 1 second)", () => {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      999,
    );
    assert.equal(timestep.scale, "second", "should have right scale");
    assert.equal(timestep.step, 1, "should have right step size");
  });

  // TODO: check internals - maybe should work for 1000?
  it("should work with specified scale (1 second)", () => {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      1001,
    );
    assert.equal(timestep.scale, "second", "should have right scale");
    assert.equal(timestep.step, 5, "should have right step size");
  });

  it("should work with specified scale (2 seconds)", () => {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      2000,
    );
    assert.equal(timestep.scale, "second", "should have right scale");
    assert.equal(timestep.step, 5, "should have right step size");
  });

  it("should work with specified scale (5 seconds)", () => {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      5001,
    );
    assert.equal(timestep.scale, "second", "should have right scale");
    assert.equal(timestep.step, 10, "should have right step size");
  });

  it("should keep year ticks when zooming out over 30,000 years", () => {
    const start = new Date(-28000, 0, 1);
    const end = new Date(2000, 0, 1);
    const span = end - start;
    const timestep = new TimeStep(start, end, span / 20);
    assert.strictEqual(timestep.scale, "year");
    assert.strictEqual(timestep.step, 5000);

    timestep.start();
    for (const year of [-30000, -25000, -20000, -15000, -10000, -5000, 0]) {
      assert.strictEqual(timestep.getCurrent().year(), year);
      timestep.next();
    }
    assert.ok(!timestep.hasNext());

    timestep.setRange(start, end, span / 5);
    assert.strictEqual(timestep.step, 10000);
    timestep.setRange(start, end, span / 40);
    assert.strictEqual(timestep.step, 1000);
  });

  it("should perform the step with a specified scale (1 year)", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "year", step: 1 });
    timestep.start();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-01-01T00:00:00.000").unix(),
      "should have the right initial value",
    );
    timestep.next();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2018-01-01T00:00:00.000").unix(),
      "should have the right value after a step",
    );
  });

  it("should perform the step with a specified scale (1 month)", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "month", step: 1 });
    timestep.start();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-01T00:00:00.000").unix(),
      "should have the right initial value",
    );
    timestep.next();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-05-01T00:00:00.000").unix(),
      "should have the right value after a step",
    );
  });

  it("should perform the step with a specified scale (1 week)", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "week", step: 1 });
    timestep.start();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-02T00:00:00.000").unix(),
      "should have the right initial value",
    );
    timestep.next();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-09T00:00:00.000").unix(),
      "should have the right value after a step",
    );
  });

  it("should perform the step with a specified scale (1 day)", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "day", step: 1 });
    timestep.start();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-03T00:00:00.000").unix(),
      "should have the right initial value",
    );
    timestep.next();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-04T00:00:00.000").unix(),
      "should have the right value after a step",
    );
  });

  it("should perform the step with a specified scale (1 hour)", () => {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "hour", step: 1 });
    timestep.start();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-03T00:00:00.000").unix(),
      "should have the right initial value",
    );
    timestep.next();
    assert.equal(
      timestep.getCurrent().unix(),
      moment("2017-04-03T01:00:00.000").unix(),
      "should have the right value after a step",
    );
  });

  for (const { step, hour, beforeMidnight } of [
    { step: 1, hour: 23, beforeMidnight: ["vis-h23", "vis-odd"] },
    { step: 4, hour: 20, beforeMidnight: ["vis-h20-h24", "vis-odd"] },
  ]) {
    it(`should tag ${step}-hour columns with the weekday of each tick`, () => {
      const timestep = new TimeStep(
        new Date(2017, 3, 1, hour),
        new Date(2017, 3, 2, step),
        undefined,
        undefined,
        { moment: (date) => moment(date).locale("fr") },
      );
      timestep.setScale({ scale: "hour", step });
      timestep.start();

      let classes = timestep.getClassName().split(" ");
      assert.ok(classes.includes("vis-saturday"));
      for (const className of beforeMidnight) {
        assert.ok(classes.includes(className));
      }

      timestep.next();

      classes = timestep.getClassName().split(" ");
      assert.ok(classes.includes("vis-sunday"));
      assert.ok(!classes.includes("vis-saturday"));
      assert.ok(classes.includes(step === 1 ? "vis-h0" : "vis-h0-h4"));
      assert.strictEqual(timestep.getCurrent().locale(), "fr");
    });
  }

  it("should not tag a 2-day (day/step-2) column with a weekday class", () => {
    const timestep = new TimeStep(new Date(2017, 3, 1), new Date(2017, 3, 30));
    timestep.setScale({ scale: "day", step: 2 });
    timestep.current = moment(new Date(2017, 3, 1));
    const classNames = timestep.getClassName();
    assert.ok(
      !/vis-(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/.test(
        classNames,
      ),
      "a 2-day column must not carry a weekday class, got: " + classNames,
    );
  });

  it("should tag a 1-day (day/step-1) column with its weekday class", () => {
    const timestep = new TimeStep(new Date(2017, 3, 1), new Date(2017, 3, 30));
    timestep.setScale({ scale: "day", step: 1 });
    const current = moment(new Date(2017, 3, 1));
    timestep.current = current;
    const weekday = current.locale("en").format("dddd").toLowerCase();
    assert.ok(
      timestep
        .getClassName()
        .split(" ")
        .includes("vis-" + weekday),
      "a 1-day column should carry its weekday class (vis-" + weekday + ")",
    );
  });

  describe("snap", () => {
    [
      ["2023-02-10T10:00:00", 1, "2023-01-01T00:00:00"],
      ["2023-06-30T10:00:00", 1, "2023-01-01T00:00:00"],
      ["2023-07-20T10:00:00", 1, "2024-01-01T00:00:00"],
      ["2023-01-01T00:00:00", 1, "2023-01-01T00:00:00"],
      ["2023-02-10T10:00:00", 5, "2025-01-01T00:00:00"],
      ["2023-02-10T10:00:00", 10, "2020-01-01T00:00:00"],
    ].forEach(([date, step, expected]) => {
      it(`should snap ${date} to the first day of a year (step ${step})`, () => {
        const snapped = TimeStep.snap(new Date(date), "year", step);
        assert.equal(moment(snapped).format("YYYY-MM-DDTHH:mm:ss"), expected);
      });
    });
  });
});
