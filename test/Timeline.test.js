import { DataSet } from "vis-data/esnext";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  it,
  vi,
} from "vitest";

import Graph2d from "../lib/timeline/Graph2d.js";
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

  describe("getItemRange()", function () {
    const hour = 1000 * 60 * 60;
    const now = Date.now();

    // happy-dom has no layout and a timeline without a size is not drawn
    const layout = { offsetWidth: 900, offsetHeight: 400 };

    beforeEach(function () {
      vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
      for (const [name, size] of Object.entries(layout)) {
        Object.defineProperty(window.HTMLDivElement.prototype, name, {
          configurable: true,
          get() {
            return this.classList.contains("vis-timeline") ? size : 0;
          },
        });
      }
    });

    afterEach(function () {
      vi.useRealTimers();
      for (const name of Object.keys(layout)) {
        delete window.HTMLDivElement.prototype[name];
      }
    });

    function buildTimeline(type, options) {
      const duration = ["range", "background"].includes(type) ? hour : 0;
      function buildItem(id, start) {
        return {
          id,
          content: id,
          start,
          end: duration ? start + duration : undefined,
          type,
        };
      }
      const timeline = new Timeline(
        document.createElement("div"),
        [
          buildItem("past", now - 30 * 24 * hour),
          buildItem("near", now + 24 * hour),
          buildItem("future", now + 30 * 24 * hour),
        ],
        { autoResize: false, ...options },
      );
      vi.runAllTimers();
      return timeline;
    }

    function getDrawnItems(timeline) {
      return Array.from(
        timeline.dom.root.querySelectorAll(".vis-item-content"),
        (content) => content.textContent,
      ).toSorted();
    }

    it.for(["box", "point", "range", "background"])(
      "should not leave %s items outside the window in the DOM",
      function (type, { expect }) {
        const timeline = buildTimeline(type, {
          start: now,
          end: now + 48 * hour,
        });
        expect(getDrawnItems(timeline)).toEqual(["near"]);

        const { min, max } = timeline.getItemRange();
        expect(min.valueOf()).toBeLessThanOrEqual(now - 30 * 24 * hour);
        expect(max.valueOf()).toBeGreaterThanOrEqual(now + 30 * 24 * hour);
        expect(getDrawnItems(timeline)).toEqual(["near"]);
      },
    );

    it("should not leave items before the start option in the DOM", function ({
      expect,
    }) {
      const timeline = buildTimeline("box", { start: now });
      timeline.redraw();
      vi.runAllTimers();
      expect(getDrawnItems(timeline)).toEqual(["future", "near"]);
    });

    it("should draw all items in the right place after the first fit", function ({
      expect,
    }) {
      const timeline = new Timeline(document.createElement("div"), null, {
        autoResize: false,
      });
      vi.runAllTimers();
      timeline.setItems(
        [-30, 1, 30].map((day) => ({
          id: day,
          content: `day ${day}`,
          start: now + day * 24 * hour,
        })),
      );
      vi.runAllTimers();

      for (const item of Object.values(timeline.itemSet.items)) {
        expect(item.displayed, `${item.id} is not drawn`).toBe(true);
        expect(item.left).toBe(timeline._toScreen(item.data.start));
      }
    });
  });

  it("should ignore a scroll event that arrives after destroy", function ({
    expect,
  }) {
    const timeline = new Timeline(document.createElement("div"), [], {
      verticalScroll: true,
    });
    const { leftContainer, rightContainer } = timeline.dom;
    timeline.destroy();

    expect(() => {
      leftContainer.dispatchEvent(new window.Event("scroll"));
      rightContainer.dispatchEvent(new window.Event("scroll"));
    }).not.toThrow();
  });

  it("should remove its DOM event listeners on destroy", function ({ expect }) {
    const divPrototype = Object.getPrototypeOf(document.createElement("div"));
    const add = vi.spyOn(divPrototype, "addEventListener");
    const timeline = new Timeline(document.createElement("div"), [], {});
    timeline.addCustomTime(new Date(), "bar");
    timeline.setCustomTimeMarker("title", "bar", true);
    const calls = add.mock.calls.slice();
    add.mockRestore();

    // Hammer removes its own pointer listeners.
    const signals = calls
      .filter(([, listener]) => listener.name.startsWith("bound "))
      .map(([, , options]) => options?.signal);
    expect(signals.length).toBeGreaterThan(0);
    expect(signals.every((signal) => signal?.aborted === false)).toBe(true);

    timeline.destroy();
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  describe("range drag termination", function () {
    const cases = [
      { name: "pan end", event: "panend", finalEvent: true },
      { name: "pan cancellation", event: "pancancel", finalEvent: true },
      { name: "move disabled during drag", event: "panend", disableMove: true },
      { name: "pinch blocks dragging", event: "panend", blockDrag: true },
    ];

    it.for(cases)(
      "should release the range after $name",
      async function (scenario, { expect }) {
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
      },
    );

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

  describe("initial draw", function () {
    const items = [{ id: 1, start: "2014-01-21", end: "2014-01-25" }];
    let offsetWidth;
    let requestAnimationFrame;

    beforeAll(function () {
      // only the first draw counts, not the redraws of the next frame
      requestAnimationFrame = global.requestAnimationFrame;
      global.requestAnimationFrame = () => {};

      // happy-dom has no layout and nothing is drawn without a width
      const { prototype } = window.HTMLElement;
      offsetWidth = Object.getOwnPropertyDescriptor(prototype, "offsetWidth");
      Object.defineProperty(prototype, "offsetWidth", {
        configurable: true,
        get() {
          return this.classList.contains("vis-timeline") ? 1000 : 0;
        },
      });
    });

    afterAll(function () {
      global.requestAnimationFrame = requestAnimationFrame;

      const { prototype } = window.HTMLElement;
      Object.defineProperty(prototype, "offsetWidth", offsetWidth);
    });

    const midnight = new Date().setHours(0, 0, 0, 0);
    const day = 24 * 60 * 60 * 1000;
    [
      { name: "no start and end", options: {} },
      {
        name: "start and end",
        options: { start: "2014-01-18", end: "2014-01-30" },
      },
      { name: "only start", options: { start: "2014-01-18" } },
      { name: "only end", options: { end: "2014-01-30" } },
      {
        name: "start and end equal to the default window",
        options: { start: midnight - 3 * day, end: midnight + 3 * day },
      },
    ].forEach(({ name, options }) => {
      it(`should show the timeline right away with ${name}`, function ({
        expect,
      }) {
        const { dom } = new Timeline(document.createElement("div"), items, {
          autoResize: false,
          ...options,
        });

        expect(dom.root.style.visibility).toBe("visible");
        expect(dom.loadingScreen.parentNode).toBeNull();
      });
    });

    it("should show a Graph2d right away with start and end", function ({
      expect,
    }) {
      const { dom } = new Graph2d(
        document.createElement("div"),
        [{ x: "2014-01-21", y: 10 }],
        { autoResize: false, start: "2014-01-18", end: "2014-01-30" },
      );

      expect(dom.root.style.visibility).toBe("visible");
      expect(dom.loadingScreen.parentNode).toBeNull();
    });

    it("should not call onInitialDrawComplete after destroy", async function ({
      expect,
    }) {
      let called = false;
      const timeline = new Timeline(document.createElement("div"), items, {
        autoResize: false,
        start: "2014-01-18",
        onInitialDrawComplete: () => {
          called = true;
        },
      });
      timeline.destroy();
      await sleep(5);

      expect(called).toBe(false);
    });

    it("should place the items for the fitted window", function ({ expect }) {
      const timeline = new Timeline(document.createElement("div"), null, {
        autoResize: false,
      });
      timeline.setItems(items);

      const [item] = Object.values(timeline.itemSet.items);
      expect(item.left).toBe(timeline._toScreen(item.data.start));
    });
  });
});
