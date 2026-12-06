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

  it("lets keyboard users toggle nested groups without losing focus on redraw", () => {
    const container = document.body.appendChild(document.createElement("div"));
    const timeline = new Timeline(container, [], { autoResize: false });
    const groups = new DataSet([
      { id: 1, content: "Parent", nestedGroups: [2] },
      { id: 2, content: "Child" },
    ]);

    try {
      timeline.setGroups(groups);
      timeline.itemSet._orderGroups();
      const button = container.querySelector(".vis-label button");
      assert.ok(button, "a parent group has a native disclosure button");
      assert.equal(container.querySelectorAll(".vis-label button").length, 1);
      assert.equal(button.type, "button");
      assert.equal(
        document.getElementById(button.getAttribute("aria-labelledby"))
          .textContent,
        "Parent",
      );
      assert.equal(button.getAttribute("aria-expanded"), "true");
      button.focus();

      // Keyboard activation of a native button dispatches a click without coordinates.
      button.click();
      timeline.itemSet._orderGroups();
      assert.equal(groups.get(2).visible, false);
      assert.equal(button.getAttribute("aria-expanded"), "false");
      assert.equal(document.activeElement, button);

      button.click();
      timeline.itemSet._orderGroups();
      assert.equal(groups.get(2).visible, true);
      assert.equal(button.getAttribute("aria-expanded"), "true");
      assert.equal(document.activeElement, button);

      groups.update({ id: 1, nestedGroups: null });
      assert.equal(container.querySelector(".vis-label button"), null);
    } finally {
      timeline.destroy();
      container.remove();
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
