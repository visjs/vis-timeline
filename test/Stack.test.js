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
  it("reuses the first free row, even if a lower row became free earlier", function ({
    expect,
  }) {
    const items = [
      item("a", 0, 30),
      item("b", 1, 10),
      item("c", 2, 4),
      item("d", 11, 30),
      item("e", 30, 30),
    ];
    stack(items, margin, true);
    expect(items.map((i) => i.top)).toEqual([20, 60, 100, 60, 20]);
  });

  it("uses the right edge, horizontal margin and collision tolerance in RTL", function ({
    expect,
  }) {
    const items = [0, 11.9995, 23.997].map((right, id) => ({
      ...item(id, 0, 10),
      right,
      options: { rtl: true },
    }));
    stack(items, { axis: 20, item: { horizontal: 2, vertical: 10 } }, true);
    expect(items.map((i) => i.top)).toEqual([20, 20, 60]);
  });

  it("stops before moving the remaining items when a redraw is cancelled", function ({
    expect,
  }) {
    const items = [0, 1, 2].map((id) => item(id, 0, 10));
    let calls = 0;
    expect(stack(items, margin, true, () => ++calls === 2)).toBe(true);
    expect(items.map((i) => i.top)).toEqual([20, 60, null]);
  });

  it("does not rescan every earlier width in a dense stack", function ({
    expect,
  }) {
    let reads = 0;
    const items = Array.from({ length: 128 }, (_, id) => ({
      ...item(id, 0, 10),
      get width() {
        reads++;
        return 10;
      },
    }));
    stack(items, margin, true);
    expect(items[127].top).toBe(20 + 127 * 40);
    expect(reads).toBeLessThan(4 * items.length);
  });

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
