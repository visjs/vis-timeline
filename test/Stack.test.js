import assert from "node:assert";

import { stack } from "../lib/timeline/Stack.js";

const margin = { axis: 20, item: { horizontal: 0, vertical: 10 } };

const item = (id, left, width) => ({
  id,
  left,
  width,
  height: 30,
  top: null,
  stack: true,
  options: { rtl: false },
});

describe("Timeline stack", () => {
  it("keeps touching items on one row when a custom order places the later one first", () => {
    const first = item("first", 0, 100);
    const second = item("second", 100, 100);

    // A custom `order` option can hand the items over in any order, not only by start.
    stack([second, first], margin, true);

    assert.strictEqual(second.top, margin.axis);
    assert.strictEqual(first.top, margin.axis);
  });

  it("still stacks items that overlap when a custom order places the later one first", () => {
    const first = item("first", 0, 100);
    const second = item("second", 99, 100);

    stack([second, first], margin, true);

    assert.strictEqual(second.top, margin.axis);
    assert.strictEqual(first.top, margin.axis + 30 + margin.item.vertical);
  });

  it("keeps touching items on one row in start order", () => {
    const first = item("first", 0, 100);
    const second = item("second", 100, 100);

    stack([first, second], margin, true);

    assert.strictEqual(first.top, margin.axis);
    assert.strictEqual(second.top, margin.axis);
  });
});
