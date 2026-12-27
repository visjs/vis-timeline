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

  describe("vertical scrollbar gestures", () => {
    let timeline;

    beforeEach(() => {
      timeline = new Timeline(document.createElement("div"), [], {
        verticalScroll: true,
        groupEditable: { order: true },
      });
    });

    afterEach(() => timeline.destroy());

    function panelWithScrollbar(panel, clientLeft, width = 20) {
      // jsdom has no layout. Model a 100px panel scaled to twice its size.
      Object.defineProperties(panel, {
        offsetWidth: { value: 100 },
        clientLeft: { value: clientLeft },
        clientWidth: { value: 100 - width },
      });
      panel.getBoundingClientRect = () => ({ left: 50, width: 200 });
      return panel;
    }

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
      assert.equal(event.defaultPrevented, false);
      return received;
    }

    it("leaves both scrollbar gutters to the browser", () => {
      const left = panelWithScrollbar(timeline.dom.leftContainer, 20);
      const right = panelWithScrollbar(timeline.dom.rightContainer, 0);
      for (const type of ["pointerdown", "mousedown"]) {
        assert.deepStrictEqual(press(left, 89, type), []);
        assert.deepStrictEqual(press(right, 210, type), []);
        assert.deepStrictEqual(press(left, 90, type), [
          left,
          timeline.dom.root,
        ]);
        assert.deepStrictEqual(press(right, 209, type), [
          right,
          timeline.dom.root,
        ]);
      }
    });

    it("keeps group content and panels without a gutter draggable", () => {
      const { root, left, leftContainer, rightContainer } = timeline.dom;
      panelWithScrollbar(leftContainer, 20);
      panelWithScrollbar(rightContainer, 0, 0);
      assert.deepStrictEqual(press(left, 60), [leftContainer, root]);
      assert.deepStrictEqual(press(rightContainer, 249), [
        rightContainer,
        root,
      ]);
      timeline.setOptions({ verticalScroll: false });
      assert.deepStrictEqual(press(leftContainer, 60), [leftContainer, root]);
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
