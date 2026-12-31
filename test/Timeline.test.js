import { DataSet } from "vis-data/esnext";
import { describe, it } from "vitest";

import Timeline from "../lib/timeline/Timeline.js";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("Timeline", function () {
  it("should not throw when updating data in close succession", async function () {
    const timeline = new Timeline(document.createElement("div"), []);

    const events = [
      { start: new Date(), id: 1 },
      { start: new Date(), id: 2 },
    ];

    timeline.setItems(new DataSet(events));

    timeline.setSelection([events[0].id], { animation: false });

    await sleep(5);

    timeline.setItems(
      new DataSet([
        { start: new Date(), id: 3 },
        { start: new Date(), id: 4 },
        { start: new Date(), id: 5 },
      ]),
    );
  });

  it("setItems(null) should not crash", function () {
    const timeline = new Timeline(document.createElement("div"), []);

    timeline.setItems(null);
  });
  it("setItems(with custom ID property) should work", function ({ expect }) {
    const timeline = new Timeline(document.createElement("div"), []);
    const events = [
      { start: new Date(), fooid: 1 },
      { start: new Date(), fooid: 2 },
    ];
    const dataSet = new DataSet(events, { fieldId: "fooid" });
    timeline.setItems(dataSet);
    timeline.setSelection([2], { animation: false });
    const selectedIds = timeline.getSelection();
    expect(selectedIds.length).toBe(1);
    expect(dataSet.get(selectedIds[0]).fooid).toBe(2);
  });

  it("fit() should not zoom in on a single item with end: null", function ({
    expect,
  }) {
    const timeline = new Timeline(document.createElement("div"), [
      { id: 1, start: new Date(2020, 0, 10), end: null },
    ]);
    timeline.setWindow(new Date(2020, 0, 1), new Date(2020, 0, 5), {
      animation: false,
    });
    timeline.fit({ animation: false });

    expect(timeline.getWindow()).toEqual({
      start: new Date(2020, 0, 8),
      end: new Date(2020, 0, 12),
    });
  });

  describe("range drag termination", function () {
    for (const exit of ["pointerout", "pointerleave"]) {
      it(`should accept a new drag when a pen leaves via ${exit}`, function ({
        expect,
      }) {
        const container = document.body.appendChild(
          document.createElement("div"),
        );
        const timeline = new Timeline(container, []);
        const target = timeline.dom.centerContainer;
        const range = timeline.range;
        range.body.util.toTime = () => new Date(range.start);
        const pointer = (type, pointerId, clientX, options = {}) => {
          const element =
            type === "pointerleave" ? document.documentElement : target;
          element.dispatchEvent(
            new PointerEvent(type, {
              bubbles: type !== "pointerleave",
              pointerType: "pen",
              pointerId,
              clientX,
              buttons: type === "pointerup" ? 0 : 1,
              ...options,
            }),
          );
        };

        try {
          const cancelled = [];
          timeline.on("pancancel", (event) => cancelled.push(event));
          pointer("pointerdown", 1, 10);
          pointer("pointermove", 1, 50);
          expect(range.props.touch.dragging).toBe(true);

          pointer("pointerout", 1, 50, { relatedTarget: timeline.dom.root });
          pointer("pointerout", 2, 50);
          expect(range.props.touch.dragging).toBe(true);

          pointer(exit, 1, 50);
          expect(range.props.touch.dragging).toBe(false);
          pointer("pointerleave", 1, 50);
          expect(cancelled).toHaveLength(1);

          pointer("pointerdown", 3, 80);
          pointer("pointermove", 3, 30);
          expect(range.props.touch.dragging).toBe(true);
          pointer("pointerup", 3, 30);
          expect(range.props.touch.dragging).toBe(false);
        } finally {
          timeline.destroy();
          container.remove();
        }
      });
    }

    const cases = [
      { name: "pan end", event: "panend", finalEvent: true },
      { name: "pan cancellation", event: "pancancel", finalEvent: true },
      { name: "move disabled during drag", event: "panend", disableMove: true },
      { name: "pinch blocks dragging", event: "panend", blockDrag: true },
    ];

    for (const scenario of cases) {
      it(`should release the range after ${scenario.name}`, async function ({
        expect,
      }) {
        const timeline = new Timeline(document.createElement("div"), []);
        const range = timeline.range;
        try {
          range.props.touch.allowDragging = true;
          range.body.util.toTime = () => new Date(range.start);
          timeline.timelineListeners.panstart({
            type: "panstart",
            target: timeline.dom.centerContainer,
            center: { x: 0, y: 0 },
          });
          expect(range.props.touch.dragging).toBe(true);
          expect(timeline.dom.root.style.cursor).toBe("move");

          const events = [];
          timeline.on("rangechanged", (event) => events.push(event));
          if (scenario.disableMove) timeline.setOptions({ moveable: false });
          if (scenario.blockDrag) range.props.touch.allowDragging = false;
          timeline.timelineListeners[scenario.event]?.({
            type: scenario.event,
            target: timeline.dom.centerContainer,
          });

          expect(range.props.touch.dragging).toBe(false);
          expect(timeline.dom.root.style.cursor).toBe("auto");
          expect(events.length).toBe(scenario.finalEvent ? 1 : 0);
          if (scenario.finalEvent)
            expect(events[0].event.type).toBe(scenario.event);

          const start = new Date(2020, 0, 1);
          const end = new Date(2020, 0, 8);
          await new Promise((resolve) => {
            timeline.setWindow(
              start,
              end,
              { animation: { duration: 10 } },
              resolve,
            );
          });
          expect(timeline.getWindow()).toEqual({ start, end });
        } finally {
          timeline.destroy();
        }
      });
    }

    it("should release an interrupted range drag when clickToUse deactivates", async function ({
      expect,
    }) {
      const timeline = new Timeline(document.createElement("div"), [], {
        clickToUse: true,
      });
      const range = timeline.range;
      try {
        timeline.activator.activate();
        range.props.touch.allowDragging = true;
        range.body.util.toTime = () => new Date(range.start);
        timeline.timelineListeners.panstart({
          type: "panstart",
          target: timeline.dom.centerContainer,
          center: { x: 0, y: 0 },
        });
        expect(range.props.touch.dragging).toBe(true);
        expect(timeline.dom.root.style.cursor).toBe("move");

        const events = [];
        timeline.on("rangechanged", (event) => events.push(event));
        timeline.activator.deactivate();
        expect(timeline.isActive()).toBe(false);

        timeline.timelineListeners.panend({
          type: "panend",
          target: timeline.dom.centerContainer,
        });
        expect(range.props.touch.dragging).toBe(false);
        expect(timeline.dom.root.style.cursor).toBe("auto");
        expect(events.length).toBe(0);

        timeline.activator.activate();
        const before = timeline.getWindow();
        await new Promise((resolve) => {
          timeline.zoomIn(0.5, { animation: { duration: 10 } }, resolve);
        });
        const after = timeline.getWindow();
        expect(after.end - after.start).toBeLessThan(before.end - before.start);
      } finally {
        timeline.destroy();
      }
    });

    it("should not change the cursor when clickToUse deactivates without a range drag", function ({
      expect,
    }) {
      const timeline = new Timeline(document.createElement("div"), [], {
        clickToUse: true,
      });
      try {
        timeline.activator.activate();
        timeline.dom.root.style.cursor = "crosshair";
        timeline.activator.deactivate();
        expect(timeline.dom.root.style.cursor).toBe("crosshair");
        expect(timeline.range.props.touch.dragging).toBeFalsy();
      } finally {
        timeline.destroy();
      }
    });
  });

  describe("xss option", function () {
    const content = '<a href="#" onclick="alert(1)">link</a>';

    function buildTimeline(options) {
      const timeline = new Timeline(
        document.createElement("div"),
        [{ id: 1, group: 1, content, start: new Date(2020, 0, 1) }],
        [{ id: 1, content }],
        options,
      );
      timeline.addCustomTime(new Date(2020, 0, 1), "marker");
      return timeline;
    }

    // Rendered after all timelines exist, so that a later one could interfere.
    function render(timeline) {
      const { groups, items } = timeline.itemSet;
      groups[1].setData({ content });
      items[1].redraw();
      timeline.setCustomTimeMarker(content, "marker");
      return [
        groups[1].dom.inner.innerHTML,
        items[1].dom.content.innerHTML,
        timeline.customTimes[0].marker.innerHTML,
      ];
    }

    it("should not affect other timelines on the same page", function ({
      expect,
    }) {
      const filtered = buildTimeline({});
      const custom = buildTimeline({
        xss: { filterOptions: { whiteList: { a: ["onclick"] } } },
      });
      const disabled = buildTimeline({ xss: { disabled: true } });

      function expectAll(html) {
        return [html, html, html];
      }
      expect(render(filtered)).toEqual(expectAll('<a href="#">link</a>'));
      expect(render(custom)).toEqual(
        expectAll('<a onclick="alert(1)">link</a>'),
      );
      expect(render(disabled)).toEqual(expectAll(content));
    });
  });

  describe("addCustomTime", function () {
    function addBar(options) {
      const timeline = new Timeline(document.createElement("div"), []);
      timeline.addCustomTime(new Date(2020, 0, 10), "bar", options);
      return timeline;
    }

    it("should let the user drag the bar by default", function ({ expect }) {
      const [customTime] = addBar().customTimes;

      expect(customTime.hammer).toBeTruthy();
      expect(customTime.bar.classList.contains("vis-custom-time-fixed")).toBe(
        false,
      );
    });

    it("should not let the user drag the bar if editable is false", function ({
      expect,
    }) {
      const timeline = addBar({ editable: false });
      const [customTime] = timeline.customTimes;

      // The timeline's own editable option is about the items.
      timeline.setOptions({ editable: true });

      expect(customTime.hammer).toBeUndefined();
      expect(customTime.bar.classList.contains("vis-custom-time-fixed")).toBe(
        true,
      );

      const time = new Date(2020, 0, 20);
      timeline.setCustomTime(time, "bar");
      expect(timeline.getCustomTime("bar")).toEqual(time);
      timeline.removeCustomTime("bar");
      expect(timeline.customTimes.length).toBe(0);
    });
  });
});
