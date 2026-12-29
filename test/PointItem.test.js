import { describe, it } from "vitest";

import moment from "../lib/module/moment.js";
import PointItem from "../lib/timeline/component/item/PointItem.js";
import Range from "../lib/timeline/Range.js";
import TestSupport from "./TestSupport.js";

describe("Timeline PointItem", function () {
  const now = moment();

  it("should initialize with minimal data", function ({ expect }) {
    const pointItem = new PointItem({ start: now.toDate() }, null, null);
    expect(pointItem.props.content.height).toBe(0);
    expect(pointItem.data.start).toEqual(now.toDate());
  });

  it("should have a default width of 0", function ({ expect }) {
    const pointItem = new PointItem({ start: now }, null, null);
    expect(pointItem.getWidthRight()).toBe(0);
    expect(pointItem.getWidthLeft()).toBe(0);
  });

  it("should error if there is missing data", function ({ expect }) {
    expect(function () {
      new PointItem({}, null, null);
    }).toThrow(Error);
  });

  it("should be visible if the range is during", function ({ expect }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.start = now.clone().add(-1, "second");
    range.end = range.start.clone().add(1, "hour");
    const pointItem = new PointItem({ start: now.toDate() }, null, null);
    expect(pointItem.isVisible(range)).toBe(true);
  });

  it("should not be visible if the range is after", function ({ expect }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.start = now.clone().add(1, "second");
    range.end = range.start.clone().add(1, "hour");
    const pointItem = new PointItem({ start: now.toDate() }, null, null);
    expect(pointItem.isVisible(range)).toBe(false);
  });

  it("should not be visible if the range is before", function ({ expect }) {
    const now = moment();
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    range.end = now.clone().add(-1, "second");
    range.start = range.end.clone().add(-1, "hour");
    const pointItem = new PointItem({ start: now.toDate() }, null, null);
    expect(pointItem.isVisible(range)).toBe(false);
  });

  it('should be visible for a "now" point with a default range', function ({
    expect,
  }) {
    const range = new Range(TestSupport.buildSimpleTimelineRangeBody());
    const pointItem = new PointItem({ start: now.toDate() }, null, null);
    expect(pointItem.isVisible(range)).toBe(true);
  });

  describe("should redraw() and then", function () {
    it("not be dirty", function ({ expect }) {
      const pointItem = new PointItem({ start: now.toDate() }, null, {
        editable: false,
      });
      pointItem.setParent(TestSupport.buildMockItemSet());
      expect(pointItem.dirty).toBe(true);
      pointItem.redraw();
      expect(pointItem.dirty).toBe(false);
    });

    it("have point attached to its parent", function ({ expect }) {
      const pointItem = new PointItem({ start: now.toDate() }, null, {
        editable: false,
      });
      const parent = TestSupport.buildMockItemSet();
      pointItem.setParent(parent);
      expect(parent.dom.foreground.hasChildNodes()).toBe(false);
      pointItem.redraw();
      expect(parent.dom.foreground.hasChildNodes()).toBe(true);
    });

    describe("have the correct classname for", function () {
      it("a non-editable item", function ({ expect }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: false },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-readonly",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-readonly",
        );
      });

      it("an editable item (with object option)", function ({ expect }) {
        const pointItem = new PointItem({ start: now.toDate() }, null, {
          editable: { updateTime: true, updateGroup: false },
        });
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-editable",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-editable",
        );
      });

      it("an editable item (with boolean option)", function ({ expect }) {
        const pointItem = new PointItem({ start: now.toDate() }, null, {
          editable: true,
        });
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-editable",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-editable",
        );
      });

      it("an editable:false override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: false },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-readonly",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-readonly",
        );
      });

      it("an editable:true override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: true },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-editable",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-editable",
        );
      });

      it("an editable:false override item (with object option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: false },
          null,
          { editable: { updateTime: true, updateGroup: false } },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-readonly",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-readonly",
        );
      });

      it("an editable:false override item (with object option for group change)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: false },
          null,
          { editable: { updateTime: false, updateGroup: true } },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-readonly",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-readonly",
        );
      });

      it("an editable:true override item (with object option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: true },
          null,
          { editable: { updateTime: false, updateGroup: false } },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-editable",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-editable",
        );
      });

      it("an editable:true non-override item (with object option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: true },
          null,
          {
            editable: {
              updateTime: false,
              updateGroup: false,
              overrideItems: true,
            },
          },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-readonly",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-readonly",
        );
      });

      it("an editable:false non-override item (with object option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: false },
          null,
          {
            editable: {
              updateTime: true,
              updateGroup: false,
              overrideItems: true,
            },
          },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.dom.dot.className).toBe(
          "vis-item vis-dot vis-editable",
        );
        expect(pointItem.dom.point.className).toBe(
          "vis-item vis-point vis-editable",
        );
      });

      it("an editable: {updateTime} override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateTime: true } },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(undefined);
      });

      it("an editable: {updateTime} override item (with boolean option false)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateTime: true } },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(undefined);
      });

      it("an editable: {updateGroup} override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateGroup: true } },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(undefined);
        expect(pointItem.editable.updateGroup).toBe(true);
        expect(pointItem.editable.remove).toBe(undefined);
      });
    }); // have the correct classname for

    describe("have the correct property for", function () {
      it("an editable: {updateGroup} override item (with boolean option false)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateGroup: true } },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(undefined);
        expect(pointItem.editable.updateGroup).toBe(true);
        expect(pointItem.editable.remove).toBe(undefined);
      });

      it("an editable: {remove} override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { remove: true } },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(undefined);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(true);
      });

      it("an editable: {remove} override item (with boolean option false)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { remove: true } },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(undefined);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(true);
      });

      it("an editable: {updateTime, remove} override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateTime: true, remove: true } },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(true);
      });

      it("an editable: {updateTime, remove} override item (with boolean option false)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          { start: now.toDate(), editable: { updateTime: true, remove: true } },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(undefined);
        expect(pointItem.editable.remove).toBe(true);
      });

      it("an editable: {updateTime, updateGroup, remove} override item (with boolean option)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          {
            start: now.toDate(),
            editable: { updateTime: true, updateGroup: true, remove: true },
          },
          null,
          { editable: true },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(true);
        expect(pointItem.editable.remove).toBe(true);
      });

      it("an editable: {updateTime, updateGroup, remove} override item (with boolean option false)", function ({
        expect,
      }) {
        const pointItem = new PointItem(
          {
            start: now.toDate(),
            editable: { updateTime: true, updateGroup: true, remove: true },
          },
          null,
          { editable: false },
        );
        const parent = TestSupport.buildMockItemSet();
        pointItem.setParent(parent);
        pointItem.redraw();
        expect(pointItem.editable.updateTime).toBe(true);
        expect(pointItem.editable.updateGroup).toBe(true);
        expect(pointItem.editable.remove).toBe(true);
      });
    }); // have the correct property for
  }); // should redraw() and then
}); // Timeline PointItem
