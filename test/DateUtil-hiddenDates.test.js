import assert from "node:assert";

import moment from "../lib/module/moment.js";
import { updateHiddenDates } from "../lib/timeline/DateUtil.js";

describe("DateUtil.updateHiddenDates", () => {
  const weekly = (start, end) => {
    const body = {
      domProps: { centerContainer: { width: 1000 } },
      range: {
        start: moment("2014-03-04 00:00:00").valueOf(),
        end: moment("2014-03-12 00:00:00").valueOf(),
      },
    };
    updateHiddenDates(moment, body, { start, end, repeat: "weekly" });

    // only the periods inside the visible range
    return body.hiddenDates
      .filter((d) => d.end > body.range.start && d.start < body.range.end)
      .map((d) =>
        [d.start, d.end].map((t) =>
          moment(t).format("ddd YYYY-MM-DD HH:mm:ss"),
        ),
      );
  };

  it("repeats a whole weekend weekly", () => {
    assert.deepEqual(weekly("2013-10-26 00:00:00", "2013-10-28 00:00:00"), [
      ["Sat 2014-03-08 00:00:00", "Mon 2014-03-10 00:00:00"],
    ]);
  });

  it("keeps the end time of a weekly period that ends earlier in the day", () => {
    assert.deepEqual(weekly("2013-10-25 18:00:00", "2013-10-28 08:00:00"), [
      ["Fri 2014-03-07 18:00:00", "Mon 2014-03-10 08:00:00"],
    ]);
  });

  it("keeps the end time of a weekly period that ends later in the day", () => {
    assert.deepEqual(weekly("2013-10-26 00:00:00", "2013-10-27 23:59:59"), [
      ["Sat 2014-03-08 00:00:00", "Sun 2014-03-09 23:59:59"],
    ]);
  });

  it("repeats a weekly period within a single day", () => {
    assert.deepEqual(weekly("2013-10-23 12:00:00", "2013-10-23 18:00:00"), [
      ["Wed 2014-03-05 12:00:00", "Wed 2014-03-05 18:00:00"],
    ]);
  });

  it("repeats a weekly period that is defined after the visible range", () => {
    assert.deepEqual(weekly("2015-10-23 18:00:00", "2015-10-26 08:00:00"), [
      ["Fri 2014-03-07 18:00:00", "Mon 2014-03-10 08:00:00"],
    ]);
  });
});
