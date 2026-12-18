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

  it("retains measured group heights when replacing a scrolled group list", () => {
    const original = new DataSet([
      { id: 1, content: "First" },
      { id: 2, content: "Second" },
    ]);
    const timeline = new Timeline(document.createElement("div"), [], original, {
      verticalScroll: true,
    });
    try {
      // jsdom has no layout. Supply the measurements from the previous draw.
      const first = timeline.itemSet.groups[1];
      first.height = 70;
      first.props.label.height = 28;
      timeline.props.scrollTop = -45;
      const replacement = new DataSet([
        { id: 1, content: "Updated first" },
        { id: 3, content: "Third" },
      ]);
      timeline.setGroups(replacement);

      const retained = timeline.itemSet.groups[1];
      assert.equal(retained.dom.label.style.height, "70px");
      assert.equal(retained.dom.foreground.style.height, "70px");
      assert.equal(retained.dom.inner.textContent, "Updated first");
      assert.equal(timeline.itemSet.groups[2], undefined);
      assert.equal(timeline.itemSet.groups[3].height, 0);

      original.remove(1);
      assert(timeline.itemSet.groups[1]);
      replacement.remove(1);
      assert.equal(timeline.itemSet.groups[1], undefined);
    } finally {
      timeline.destroy();
    }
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
});
