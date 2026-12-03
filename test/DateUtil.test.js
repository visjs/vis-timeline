import assert from "node:assert";

import moment from "../lib/module/moment.js";
import { toScreen } from "../lib/timeline/DateUtil.js";
import Range from "../lib/timeline/Range.js";

describe("DateUtil.toScreen", () => {
  it("collapses a hidden night at the end of the last day column", () => {
    const start = Date.UTC(2026, 5, 29, 8);
    const lastDay = Date.UTC(2026, 5, 30, 8);
    const nightStart = Date.UTC(2026, 5, 30, 17);
    const nightEnd = Date.UTC(2026, 6, 1, 8);
    const end = nightStart - 1;
    const core = {
      body: {
        hiddenDates: [
          { start: Date.UTC(2026, 5, 29, 17), end: lastDay },
          { start: nightStart, end: nightEnd },
        ],
      },
      options: { moment },
      range: {
        start,
        end,
        conversion: (width, hidden) =>
          Range.conversion(start, end, width, hidden),
      },
    };
    const x = (time) => toScreen(core, new Date(time), 900);

    assert.equal(x(nightStart), x(nightEnd));
    assert.ok(x(nightEnd + 1) > x(nightEnd));
    assert.equal(x(nightEnd) - x(lastDay), x(lastDay) - x(start));
  });
});
