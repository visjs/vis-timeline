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

  describe("getItemRange()", () => {
    const hour = 1000 * 60 * 60;
    const now = Date.now();

    // jsdom has no layout and a timeline without a size is not drawn
    const layout = { offsetWidth: 900, offsetHeight: 400 };

    beforeEach(() => {
      for (const [name, size] of Object.entries(layout)) {
        Object.defineProperty(window.HTMLDivElement.prototype, name, {
          configurable: true,
          get() {
            return this.classList.contains("vis-timeline") ? size : 0;
          },
        });
      }
    });

    afterEach(() => {
      for (const name of Object.keys(layout)) {
        delete window.HTMLDivElement.prototype[name];
      }
    });

    const buildTimeline = (type, options) => {
      const duration = ["range", "background"].includes(type) ? hour : 0;
      const buildItem = (id, start) => ({
        id,
        content: id,
        start,
        end: duration ? start + duration : undefined,
        type,
      });
      const timeline = new Timeline(
        document.createElement("div"),
        [
          buildItem("past", now - 30 * 24 * hour),
          buildItem("near", now + 24 * hour),
          buildItem("future", now + 30 * 24 * hour),
        ],
        { autoResize: false, ...options },
      );
      timeline.redraw();
      return timeline;
    };

    const getDrawnItems = (timeline) =>
      Array.from(
        timeline.dom.root.querySelectorAll(".vis-item-content"),
        (content) => content.textContent,
      ).toSorted();

    for (const type of ["box", "point", "range", "background"]) {
      it(`should not leave ${type} items outside the window in the DOM`, () => {
        const timeline = buildTimeline(type, {
          start: now,
          end: now + 48 * hour,
        });
        assert.deepEqual(getDrawnItems(timeline), ["near"]);

        const { min, max } = timeline.getItemRange();
        assert(min <= now - 30 * 24 * hour);
        assert(max >= now + 30 * 24 * hour);
        assert.deepEqual(getDrawnItems(timeline), ["near"]);
      });
    }

    it("should not leave items before the start option in the DOM", () => {
      const timeline = buildTimeline("box", { start: now });
      timeline.redraw();
      assert.deepEqual(getDrawnItems(timeline), ["future", "near"]);
    });

    it("should draw all items in the right place after the first fit", () => {
      const { requestAnimationFrame } = global;
      const frames = [];
      const runFrames = () => {
        while (frames.length > 0) frames.shift()();
      };
      global.requestAnimationFrame = (callback) => frames.push(callback);

      try {
        const timeline = new Timeline(document.createElement("div"), null, {
          autoResize: false,
        });
        runFrames();
        timeline.setItems(
          [-30, 1, 30].map((day) => ({
            id: day,
            content: `day ${day}`,
            start: now + day * 24 * hour,
          })),
        );
        runFrames();

        for (const item of Object.values(timeline.itemSet.items)) {
          assert(item.displayed, `${item.id} is not drawn`);
          assert.equal(item.left, timeline._toScreen(item.data.start));
        }
      } finally {
        global.requestAnimationFrame = requestAnimationFrame;
      }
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
