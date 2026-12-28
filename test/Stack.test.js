import { describe, it } from "vitest";

import { stack } from "../lib/timeline/Stack.js";

const margin = { axis: 20, item: { horizontal: 0, vertical: 10 } };

function item(id, left, width) {
  return {
    id,
    left,
    width,
    height: 30,
    top: null,
    stack: true,
    options: { rtl: false },
  };
}

describe("Timeline stack", function () {
  it("keeps touching items on one row when a custom order places the later one first", function ({
    expect,
  }) {
    const first = item("first", 0, 100);
    const second = item("second", 100, 100);

    // A custom `order` option can hand the items over in any order, not only by start.
    stack([second, first], margin, true);

    expect(second.top).toBe(margin.axis);
    expect(first.top).toBe(margin.axis);
  });

  it("still stacks items that overlap when a custom order places the later one first", function ({
    expect,
  }) {
    const first = item("first", 0, 100);
    const second = item("second", 99, 100);

    stack([second, first], margin, true);

    expect(second.top).toBe(margin.axis);
    expect(first.top).toBe(margin.axis + 30 + margin.item.vertical);
  });

  it("keeps touching items on one row in start order", function ({ expect }) {
    const first = item("first", 0, 100);
    const second = item("second", 100, 100);

    stack([first, second], margin, true);

    expect(first.top).toBe(margin.axis);
    expect(second.top).toBe(margin.axis);
  });
});
