import { describe, it } from "vitest";

import Group from "../lib/timeline/component/Group.js";

const DAY = 24 * 60 * 60 * 1000;
const margin = { axis: 20, item: { horizontal: 10, vertical: 10 } };

// A range item laid out at 10px per day, so that its position does not depend on the window.
function rangeItem(id, startDay, endDay) {
  return {
    id,
    data: { id, subgroup: "a", start: startDay * DAY, end: endDay * DAY },
    left: startDay * 10,
    width: (endDay - startDay) * 10,
    height: 30,
    top: null,
    stack: true,
    displayed: false,
    options: { rtl: false },
    setParent() {},
    isVisible(range) {
      return this.data.start < range.end && this.data.end > range.start;
    },
    show() {
      this.displayed = true;
    },
    hide() {
      this.displayed = false;
    },
    redraw() {
      this.displayed = true;
      return [];
    },
    repositionX() {},
  };
}

function createGroup(options) {
  const range = { start: 0, end: 20 * DAY };
  const itemSet = {
    options: {
      groupEditable: {},
      stack: true,
      stackSubgroups: true,
      ...options,
    },
    body: {
      emitter: { on() {}, off() {} },
      range,
      xss(html) {
        return html;
      },
    },
    groupTouchParams: { isDragging: false },
  };
  const group = new Group(1, { id: 1, subgroupStack: { a: true } }, itemSet);

  // Two overlapping items in the first window, two more that overlap each other further on.
  const items = [
    rangeItem(1, 1, 10),
    rangeItem(2, 5, 15),
    rangeItem(3, 31, 40),
    rangeItem(4, 35, 45),
  ];
  items.forEach(function (item) {
    group.add(item);
  });
  group.order();
  group.isVisible = true;

  return { group, items, range };
}

function redrawAfterZoomOut(options) {
  const { group, items, range } = createGroup(options);
  group._redrawItems(true, true, margin, range);

  range.end = 50 * DAY;
  group._redrawItems(true, true, margin, range);

  return items.map(function (item) {
    return item.top;
  });
}

describe("Timeline Group", function () {
  describe("subgroup stacking", function () {
    it("stacks items that come into view when zooming out", function ({
      expect,
    }) {
      const [, , top3, top4] = redrawAfterZoomOut({});

      expect(top3).not.toBe(top4);
    });

    it("stacks items that come into view when zooming out with a custom order", function ({
      expect,
    }) {
      const [, , top3, top4] = redrawAfterZoomOut({
        order: function (a, b) {
          return a.id - b.id;
        },
      });

      expect(top3).not.toBe(null);
      expect(top3).not.toBe(top4);
    });

    it("places items the same way with and without a custom order", function ({
      expect,
    }) {
      expect(
        redrawAfterZoomOut({
          order: function (a, b) {
            return a.id - b.id;
          },
        }),
      ).toStrictEqual(redrawAfterZoomOut({}));
    });
  });

  describe("stack: false", () => {
    [true, false].forEach((stackSubgroups) => {
      it(`does not stack items with a custom order (stackSubgroups: ${stackSubgroups})`, () => {
        const options = { stack: false, stackSubgroups };
        const tops = redrawAfterZoomOut({
          ...options,
          order: (a, b) => a.id - b.id,
        });

        assert.strictEqual(new Set(tops).size, 1);
        assert.deepStrictEqual(tops, redrawAfterZoomOut(options));
      });
    });
  });
});
