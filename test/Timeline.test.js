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

  function groupLabels(timeline) {
    return Array.from(
      timeline.dom.root.querySelectorAll(".vis-label"),
      (label) => label.textContent,
    );
  }

  it("keeps explicitly hidden groups hidden when expanding their parent", () => {
    const groups = new DataSet([
      { id: 1, content: "Parent", nestedGroups: [2, 3] },
      { id: 2, content: "Hidden", visible: false },
      { id: 3, content: "Shown" },
    ]);
    const timeline = new Timeline(document.createElement("div"), [], groups);
    const parent = timeline.itemSet.groups[1];

    timeline.itemSet.toggleGroupShowNested(parent);
    assert.deepStrictEqual(groupLabels(timeline), ["Parent"]);

    timeline.itemSet.toggleGroupShowNested(parent);
    assert.deepStrictEqual(groupLabels(timeline), ["Parent", "Shown"]);
    timeline.destroy();
  });

  it("respects visibility changes while an ancestor is collapsed", () => {
    const groups = new DataSet([
      { id: 1, content: "Parent", nestedGroups: [2], showNested: false },
      { id: 2, content: "Child", nestedGroups: [3, 4] },
      { id: 3, content: "Initially hidden", visible: false },
      { id: 4, content: "Initially shown" },
    ]);
    const timeline = new Timeline(document.createElement("div"), [], groups);

    groups.update([
      { id: 3, visible: true },
      { id: 4, visible: false },
    ]);
    assert.deepStrictEqual(groupLabels(timeline), ["Parent"]);

    timeline.itemSet.toggleGroupShowNested(timeline.itemSet.groups[1]);
    assert.deepStrictEqual(groupLabels(timeline), [
      "Parent",
      "Child",
      "Initially hidden",
    ]);
    timeline.destroy();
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
