import assert from "node:assert";

import jsdom_global from "jsdom-global";
import { DataSet } from "vis-data/esnext";

import Timeline from "../lib/timeline/Timeline.js";

const internals = {};

describe("Timeline", () => {
  before(() => {
    internals.jsdom = jsdom_global({
      pretendToBeVisual: true,
    });
    global["Element"] = window.Element;
    global["requestAnimationFrame"] = (cb) => {
      cb();
    };
  });

  after(() => {
    internals.jsdom();
  });

  describe("doubleClick", () => {
    let timeline;
    let events;

    beforeEach(() => {
      timeline = new Timeline(document.createElement("div"), []);
      // jsdom does not lay out the time axis.
      timeline.timeAxis.step = { scale: "day", step: 1 };
      events = [];
      timeline.on("doubleClick", (properties) => events.push(properties));
    });

    afterEach(() => timeline.destroy());

    function doubleTap() {
      const srcEvent = new window.PointerEvent("pointerup", {
        pointerType: "touch",
        clientX: 42,
        clientY: 17,
      });
      timeline.dom.center.dispatchEvent(srcEvent);
      timeline.emit("doubletap", { pointerType: "touch", srcEvent });
      return srcEvent;
    }

    it("reports a touch double tap even without a native dblclick", () => {
      const srcEvent = doubleTap();
      assert.equal(events.length, 1);
      assert.strictEqual(events[0].event, srcEvent);
      assert.equal(events[0].what, "background");
      assert.equal(events[0].x, 42);
      assert.equal(events[0].y, 17);
    });

    it("uses the released touch for coordinates on touchend", () => {
      const srcEvent = new window.TouchEvent("touchend", {
        changedTouches: [
          {
            target: timeline.dom.center,
            clientX: 42,
            clientY: 17,
            pageX: 52,
            pageY: 27,
          },
        ],
      });
      timeline.emit("doubletap", { pointerType: "touch", srcEvent });

      assert.equal(events.length, 1);
      assert.strictEqual(events[0].event, srcEvent);
      assert.equal(events[0].x, 42);
      assert.equal(events[0].pageX, 52);
      assert.equal(events[0].pageY, 27);
    });

    it("ignores a native dblclick for the same touch gesture", () => {
      const srcEvent = doubleTap();
      timeline.dom.root.dispatchEvent(
        new window.MouseEvent("dblclick", { detail: 2 }),
      );
      assert.equal(events.length, 1);
      assert.strictEqual(events[0].event, srcEvent);
    });

    it("keeps native mouse double clicks after a touch without a dblclick", () => {
      doubleTap();
      events.length = 0;
      timeline.emit("touch", { pointerType: "mouse" });
      timeline.emit("doubletap", { pointerType: "mouse" });
      assert.equal(events.length, 0);
      const dblclick = new window.MouseEvent("dblclick", { detail: 2 });
      timeline.dom.root.dispatchEvent(dblclick);
      assert.equal(events.length, 1);
      assert.strictEqual(events[0].event, dblclick);
    });
  });

  it("should not throw when updating data in close succession", (done) => {
    const timeline = new Timeline(document.createElement("div"), []);

    const events = [
      { start: new Date(), id: 1 },
      { start: new Date(), id: 2 },
    ];

    timeline.setItems(new DataSet(events));

    setTimeout(() => {
      timeline.setItems(
        new DataSet([
          { start: new Date(), id: 3 },
          { start: new Date(), id: 4 },
          { start: new Date(), id: 5 },
        ]),
      );

      done();
    }, 5);

    timeline.setSelection([events[0].id], { animation: false });
  });

  it("setItems(null) should not crash", function () {
    const timeline = new Timeline(document.createElement("div"), []);

    timeline.setItems(null);
  });
  it("setItems(with custom ID property) should work", function () {
    const timeline = new Timeline(document.createElement("div"), []);
    const events = [
      { start: new Date(), fooid: 1 },
      { start: new Date(), fooid: 2 },
    ];
    const dataSet = new DataSet(events, { fieldId: "fooid" });
    timeline.setItems(dataSet);
    timeline.setSelection([2], { animation: false });
    const selectedIds = timeline.getSelection();
    assert(selectedIds.length === 1);
    assert(dataSet.get(selectedIds[0]).fooid === 2);
  });

  it("fit() should not zoom in on a single item with end: null", () => {
    const timeline = new Timeline(document.createElement("div"), [
      { id: 1, start: new Date(2020, 0, 10), end: null },
    ]);
    timeline.setWindow(new Date(2020, 0, 1), new Date(2020, 0, 5), {
      animation: false,
    });
    timeline.fit({ animation: false });

    assert.deepEqual(timeline.getWindow(), {
      start: new Date(2020, 0, 8),
      end: new Date(2020, 0, 12),
    });
  });

  describe("xss option", () => {
    const content = '<a href="#" onclick="alert(1)">link</a>';

    const buildTimeline = (options) => {
      const timeline = new Timeline(
        document.createElement("div"),
        [{ id: 1, group: 1, content, start: new Date(2020, 0, 1) }],
        [{ id: 1, content }],
        options,
      );
      timeline.addCustomTime(new Date(2020, 0, 1), "marker");
      return timeline;
    };

    // Rendered after all timelines exist, so that a later one could interfere.
    const render = (timeline) => {
      const { groups, items } = timeline.itemSet;
      groups[1].setData({ content });
      items[1].redraw();
      timeline.setCustomTimeMarker(content, "marker");
      return [
        groups[1].dom.inner.innerHTML,
        items[1].dom.content.innerHTML,
        timeline.customTimes[0].marker.innerHTML,
      ];
    };

    it("should not affect other timelines on the same page", () => {
      const filtered = buildTimeline({});
      const custom = buildTimeline({
        xss: { filterOptions: { whiteList: { a: ["onclick"] } } },
      });
      const disabled = buildTimeline({ xss: { disabled: true } });

      const expectAll = (html) => [html, html, html];
      assert.deepEqual(render(filtered), expectAll('<a href="#">link</a>'));
      assert.deepEqual(
        render(custom),
        expectAll('<a onclick="alert(1)">link</a>'),
      );
      assert.deepEqual(render(disabled), expectAll(content));
    });
  });

  describe("addCustomTime", () => {
    const addBar = (options) => {
      const timeline = new Timeline(document.createElement("div"), []);
      timeline.addCustomTime(new Date(2020, 0, 10), "bar", options);
      return timeline;
    };

    it("should let the user drag the bar by default", () => {
      const [customTime] = addBar().customTimes;

      assert.ok(customTime.hammer);
      assert.ok(!customTime.bar.classList.contains("vis-custom-time-fixed"));
    });

    it("should not let the user drag the bar if editable is false", () => {
      const timeline = addBar({ editable: false });
      const [customTime] = timeline.customTimes;

      // The timeline's own editable option is about the items.
      timeline.setOptions({ editable: true });

      assert.equal(customTime.hammer, undefined);
      assert.ok(customTime.bar.classList.contains("vis-custom-time-fixed"));

      const time = new Date(2020, 0, 20);
      timeline.setCustomTime(time, "bar");
      assert.deepEqual(timeline.getCustomTime("bar"), time);
      timeline.removeCustomTime("bar");
      assert.equal(timeline.customTimes.length, 0);
    });
  });
});
