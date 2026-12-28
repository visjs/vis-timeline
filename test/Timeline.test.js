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
