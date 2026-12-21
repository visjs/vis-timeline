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

  describe("range drag termination", () => {
    const cases = [
      { name: "pan end", event: "panend", finalEvent: true },
      { name: "pan cancellation", event: "pancancel", finalEvent: true },
      { name: "move disabled during drag", event: "panend", disableMove: true },
      { name: "pinch blocks dragging", event: "panend", blockDrag: true },
    ];

    for (const scenario of cases) {
      it(`should release the range after ${scenario.name}`, async () => {
        const timeline = new Timeline(document.createElement("div"), []);
        const range = timeline.range;
        try {
          range.props.touch.allowDragging = true;
          range.body.util.toTime = () => new Date(range.start);
          // Use the handlers Core registers with Hammer (mocked in Node).
          timeline.timelineListeners.panstart({
            type: "panstart",
            target: timeline.dom.centerContainer,
            center: { x: 0, y: 0 },
          });
          assert.equal(range.props.touch.dragging, true);
          assert.equal(timeline.dom.root.style.cursor, "move");

          const events = [];
          timeline.on("rangechanged", (event) => events.push(event));
          if (scenario.disableMove) timeline.setOptions({ moveable: false });
          if (scenario.blockDrag) range.props.touch.allowDragging = false;

          timeline.timelineListeners[scenario.event]?.({
            type: scenario.event,
            target: timeline.dom.centerContainer,
          });

          assert.equal(range.props.touch.dragging, false);
          assert.equal(timeline.dom.root.style.cursor, "auto");
          assert.equal(events.length, scenario.finalEvent ? 1 : 0);
          if (scenario.finalEvent) {
            assert.equal(events[0].event.type, scenario.event);
          }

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
          assert.deepEqual(timeline.getWindow(), { start, end });
        } finally {
          timeline.destroy();
        }
      });
    }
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
});
