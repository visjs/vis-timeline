import { describe, it } from "vitest";

import moment from "../lib/module/moment.js";
import TimeStep from "../lib/timeline/TimeStep.js";

describe("TimeStep", function () {
  it("should work with just start and end dates", function ({ expect }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    expect(timestep.autoScale, "should autoscale if scale not specified").toBe(
      true,
    );
    expect(
      timestep.scale,
      "should default to day scale if scale not specified",
    ).toBe("day");
    expect(
      timestep.step,
      "should default to 1 day step if scale not specified",
    ).toBe(1);
  });

  it("should work with specified scale (just under 1 second)", function ({
    expect,
  }) {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      999,
    );
    expect(timestep.scale, "should have right scale").toBe("second");
    expect(timestep.step, "should have right step size").toBe(1);
  });

  // TODO: check internals - maybe should work for 1000?
  it("should work with specified scale (1 second)", function ({ expect }) {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      1001,
    );
    expect(timestep.scale, "should have right scale").toBe("second");
    expect(timestep.step, "should have right step size").toBe(5);
  });

  it("should work with specified scale (2 seconds)", function ({ expect }) {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      2000,
    );
    expect(timestep.scale, "should have right scale").toBe("second");
    expect(timestep.step, "should have right step size").toBe(5);
  });

  it("should work with specified scale (5 seconds)", function ({ expect }) {
    const timestep = new TimeStep(
      new Date(2017, 3, 3),
      new Date(2017, 3, 5),
      5001,
    );
    expect(timestep.scale, "should have right scale").toBe("second");
    expect(timestep.step, "should have right step size").toBe(10);
  });

  it("should keep year ticks when zooming out over 30,000 years", function ({
    expect,
  }) {
    const start = new Date(-28000, 0, 1);
    const end = new Date(2000, 0, 1);
    const span = end - start;
    const timestep = new TimeStep(start, end, span / 20);
    expect(timestep.scale).toBe("year");
    expect(timestep.step).toBe(5000);

    timestep.start();
    for (const year of [-30000, -25000, -20000, -15000, -10000, -5000, 0]) {
      expect(timestep.getCurrent().year()).toBe(year);
      timestep.next();
    }
    expect(timestep.hasNext()).toBe(false);

    timestep.setRange(start, end, span / 5);
    expect(timestep.step).toBe(10000);
    timestep.setRange(start, end, span / 40);
    expect(timestep.step).toBe(1000);
  });

  it("should perform the step with a specified scale (1 year)", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "year", step: 1 });
    timestep.start();
    expect(
      timestep.getCurrent().unix(),
      "should have the right initial value",
    ).toBe(moment("2017-01-01T00:00:00.000").unix());
    timestep.next();
    expect(
      timestep.getCurrent().unix(),
      "should have the right value after a step",
    ).toBe(moment("2018-01-01T00:00:00.000").unix());
  });

  it("should perform the step with a specified scale (1 month)", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "month", step: 1 });
    timestep.start();
    expect(
      timestep.getCurrent().unix(),
      "should have the right initial value",
    ).toBe(moment("2017-04-01T00:00:00.000").unix());
    timestep.next();
    expect(
      timestep.getCurrent().unix(),
      "should have the right value after a step",
    ).toBe(moment("2017-05-01T00:00:00.000").unix());
  });

  it("should perform the step with a specified scale (1 week)", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "week", step: 1 });
    timestep.start();
    expect(
      timestep.getCurrent().unix(),
      "should have the right initial value",
    ).toBe(moment("2017-04-02T00:00:00.000").unix());
    timestep.next();
    expect(
      timestep.getCurrent().unix(),
      "should have the right value after a step",
    ).toBe(moment("2017-04-09T00:00:00.000").unix());
  });

  it("should perform the step with a specified scale (1 day)", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "day", step: 1 });
    timestep.start();
    expect(
      timestep.getCurrent().unix(),
      "should have the right initial value",
    ).toBe(moment("2017-04-03T00:00:00.000").unix());
    timestep.next();
    expect(
      timestep.getCurrent().unix(),
      "should have the right value after a step",
    ).toBe(moment("2017-04-04T00:00:00.000").unix());
  });

  it("should perform the step with a specified scale (1 hour)", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 3), new Date(2017, 3, 5));
    timestep.setScale({ scale: "hour", step: 1 });
    timestep.start();
    expect(
      timestep.getCurrent().unix(),
      "should have the right initial value",
    ).toBe(moment("2017-04-03T00:00:00.000").unix());
    timestep.next();
    expect(
      timestep.getCurrent().unix(),
      "should have the right value after a step",
    ).toBe(moment("2017-04-03T01:00:00.000").unix());
  });

  it.for([
    { step: 1, hour: 23, beforeMidnight: ["vis-h23", "vis-odd"] },
    { step: 4, hour: 20, beforeMidnight: ["vis-h20-h24", "vis-odd"] },
  ])(
    "should tag $step-hour columns with the weekday of each tick",
    function ({ step, hour, beforeMidnight }, { expect }) {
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
      expect(classes.includes("vis-saturday")).toBe(true);
      for (const className of beforeMidnight) {
        expect(classes.includes(className)).toBe(true);
      }

      timestep.next();

      classes = timestep.getClassName().split(" ");
      expect(classes.includes("vis-sunday")).toBe(true);
      expect(classes.includes("vis-saturday")).toBe(false);
      expect(classes.includes(step === 1 ? "vis-h0" : "vis-h0-h4")).toBe(true);
      expect(timestep.getCurrent().locale()).toBe("fr");
    },
  );

  it("should not tag a 2-day (day/step-2) column with a weekday class", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 1), new Date(2017, 3, 30));
    timestep.setScale({ scale: "day", step: 2 });
    timestep.current = moment(new Date(2017, 3, 1));
    const classNames = timestep.getClassName();
    expect(
      /vis-(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/.test(
        classNames,
      ),
      "a 2-day column must not carry a weekday class, got: " + classNames,
    ).toBe(false);
  });

  it("should tag a 1-day (day/step-1) column with its weekday class", function ({
    expect,
  }) {
    const timestep = new TimeStep(new Date(2017, 3, 1), new Date(2017, 3, 30));
    timestep.setScale({ scale: "day", step: 1 });
    const current = moment(new Date(2017, 3, 1));
    timestep.current = current;
    const weekday = current.locale("en").format("dddd").toLowerCase();
    expect(
      timestep
        .getClassName()
        .split(" ")
        .includes("vis-" + weekday),
      "a 1-day column should carry its weekday class (vis-" + weekday + ")",
    ).toBe(true);
  });

  describe("snap", function () {
    it.for([-260000, 260000])(
      "should keep the original date when snapping year %s exceeds the Date range",
      function (year, { expect }) {
        const start = new Date(-265000, 0, 1);
        const end = new Date(265000, 0, 1);
        const timestep = new TimeStep(start, end, (end - start) / 10);
        expect(timestep.scale).toBe("year");
        expect(timestep.step).toBe(100000);

        const date = new Date(year, 0, 1, 12, 30);
        const snapped = TimeStep.snap(date, timestep.scale, timestep.step);
        expect(snapped.valueOf()).toBe(date.valueOf());
      },
    );

    it.for([
      ["minute", 10, "10:02:29.999", "10:00:00.000"],
      ["minute", 10, "10:02:30.000", "10:05:00.000"],
      ["minute", 15, "10:57:45.000", "11:00:00.000"],
      ["second", 15, "10:00:02.499", "10:00:00.000"],
      ["second", 15, "10:00:02.500", "10:00:05.000"],
      ["second", 10, "10:00:57.750", "10:01:00.000"],
    ])(
      "snaps to the nearest five units on the %s scale (step %i) at %s",
      function ([scale, step, time, expected], { expect }) {
        const date = new Date(`2024-01-01T${time}`);
        const snapped = TimeStep.snap(date, scale, step);
        expect(snapped.format("HH:mm:ss.SSS")).toBe(expected);
      },
    );

    it.for([
      {
        date: "2023-02-10T10:00:00",
        step: 1,
        expected: "2023-01-01T00:00:00",
      },
      {
        date: "2023-06-30T10:00:00",
        step: 1,
        expected: "2023-01-01T00:00:00",
      },
      {
        date: "2023-07-20T10:00:00",
        step: 1,
        expected: "2024-01-01T00:00:00",
      },
      {
        date: "2023-01-01T00:00:00",
        step: 1,
        expected: "2023-01-01T00:00:00",
      },
      {
        date: "2023-02-10T10:00:00",
        step: 5,
        expected: "2025-01-01T00:00:00",
      },
      {
        date: "2023-02-10T10:00:00",
        step: 10,
        expected: "2020-01-01T00:00:00",
      },
    ])(
      "should snap $date to the first day of a year (step $step)",
      function ({ date, step, expected }, { expect }) {
        const snapped = TimeStep.snap(new Date(date), "year", step);
        expect(moment(snapped).format("YYYY-MM-DDTHH:mm:ss")).toBe(expected);
      },
    );
  });
});
