import { DataSet } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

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

  describe("vertical scrollbar gestures", () => {
    let timeline;

    beforeEach(() => {
      timeline = new Timeline(document.createElement("div"), [], {
        verticalScroll: true,
        groupEditable: { order: true },
      });
    });

    afterEach(() => timeline.destroy());

    function press(target, clientX, type = "pointerdown") {
      // Hammer listens on the group panel and the timeline root.
      const received = [];
      const { leftContainer, rightContainer, root } = timeline.dom;
      const panels = [leftContainer, rightContainer, root];
      const record = (event) => received.push(event.currentTarget);
      for (const panel of panels) panel.addEventListener(type, record);
      const event = new window.MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX,
      });
      target.dispatchEvent(event);
      for (const panel of panels) panel.removeEventListener(type, record);
      return { received, defaultPrevented: event.defaultPrevented };
    }

    it("leaves the native scrollbar to the browser, including overlays", ({
      expect,
    }) => {
      const { leftContainer, rightContainer } = timeline.dom;
      for (const panel of [leftContainer, rightContainer]) {
        // Overlay scrollbars occupy no layout width in Firefox.
        Object.defineProperties(panel, {
          offsetWidth: { value: 100 },
          clientWidth: { value: 100 },
          clientHeight: { value: 100 },
          scrollHeight: { value: 400 },
        });
        for (const type of ["pointerdown", "mousedown"]) {
          expect(press(panel, 5, type)).toEqual({
            received: [],
            defaultPrevented: false,
          });
        }
      }
    });

    it("keeps the labels and panels without scrolling draggable", ({
      expect,
    }) => {
      const { root, left, leftContainer, rightContainer } = timeline.dom;
      Object.defineProperty(leftContainer, "scrollHeight", { value: 400 });
      expect(press(left, 5).received).toEqual([leftContainer, root]);
      expect(press(rightContainer, 5).received).toEqual([rightContainer, root]);
      timeline.setOptions({ verticalScroll: false });
      expect(press(leftContainer, 5).received).toEqual([leftContainer, root]);
    });

    it.for([
      ["scroll", {}, false, false],
      ["zoom when preferred", { preferZoom: true }, false, true],
      ["scroll without the zoom key", { zoomKey: "ctrlKey" }, false, false],
      ["zoom with the zoom key", { zoomKey: "ctrlKey" }, true, true],
      [
        "zoom without vertical scrolling",
        { verticalScroll: false },
        false,
        true,
      ],
    ])(
      "should only %s on wheel input",
      ([, options, ctrlKey, zooms], { expect }) => {
        timeline.setOptions(options);
        // Supply the viewport and content dimensions missing in the test DOM.
        const { centerContainer, center, border } = timeline.props;
        center.width = 600;
        center.height = 500;
        centerContainer.height = 200;
        border.top = border.bottom = 0;
        timeline.options.orientation.item = "top";
        const { start, end } = timeline.range;
        // happy-dom's WheelEvent lacks the pointer position and modifier keys.
        const event = new MouseEvent("wheel", { ctrlKey, cancelable: true });
        Object.defineProperty(event, "deltaY", { value: 30 });
        timeline.dom.centerContainer.dispatchEvent(event);
        expect(timeline.range.end - timeline.range.start !== end - start).toBe(
          zooms,
        );
        expect(timeline.props.scrollTop).toBe(zooms ? 0 : -30);
        expect(event.defaultPrevented).toBe(true);
      },
    );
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
