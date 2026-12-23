import assert from "node:assert";

import jsdom_global from "jsdom-global";
import { DataSet } from "vis-data/esnext";

import ItemSet from "../lib/timeline/component/ItemSet.js";
import * as DateUtil from "../lib/timeline/DateUtil.js";
import Range from "../lib/timeline/Range.js";
import util from "../lib/util.js";
import TestSupport from "./TestSupport.js";

const internals = {};

describe("Timeline ItemSet", () => {
  before(() => {
    internals.jsdom = jsdom_global();

    const rangeBody = TestSupport.buildSimpleTimelineRangeBody();
    internals.testrange = new Range(rangeBody);
    internals.testrange.setRange(
      new Date(2017, 1, 26, 13, 26, 3, 320),
      new Date(2017, 1, 26, 13, 26, 4, 320),
      false,
      false,
      null,
    );
    internals.testitems = new DataSet({
      type: {
        start: "Date",
        end: "Date",
      },
    });
    // add single items with different date types
    internals.testitems.add({
      id: 1,
      content: "Item 1",
      start: new Date(2017, 1, 26, 13, 26, 3, 600),
      type: "point",
    });
    internals.testitems.add({
      id: 2,
      content: "Item 2",
      start: new Date(2017, 1, 26, 13, 26, 5, 600),
      type: "point",
    });
  });

  after(() => {
    internals.jsdom();
  });

  const getBasicBody = () => {
    const body = {
      dom: {
        container: document.createElement("div"),
        leftContainer: document.createElement("div"),
        centerContainer: document.createElement("div"),
        top: document.createElement("div"),
        left: document.createElement("div"),
        center: document.createElement("div"),
        backgroundVertical: document.createElement("div"),
      },
      domProps: {
        root: {},
        background: {},
        centerContainer: {},
        leftContainer: {},
        rightContainer: {},
        center: {},
        left: {},
        right: {},
        top: {},
        bottom: {},
        border: {},
        scrollTop: 0,
        scrollTopMin: 0,
      },
      emitter: {
        on: () => {
          return {};
        },
        off: () => {},
        emit: () => {},
      },
      util: {},
      xss: util.xss,
    };
    return body;
  };

  it("should initialise with minimal data", () => {
    const body = getBasicBody();
    const itemset = new ItemSet(body, {});
    assert(itemset);
  });

  it("should redraw() and have the right classNames", () => {
    const body = getBasicBody();
    body.range = internals.testrange;
    const itemset = new ItemSet(body, {});
    itemset.redraw();
    assert.equal(itemset.dom.frame.className, "vis-itemset");
    assert.equal(itemset.dom.background.className, "vis-background");
    assert.equal(itemset.dom.foreground.className, "vis-foreground");
    assert.equal(itemset.dom.axis.className, "vis-axis");
    assert.equal(itemset.dom.labelSet.className, "vis-labelset");
  });

  it("should start with no items", () => {
    const body = getBasicBody();
    const itemset = new ItemSet(body, {});
    assert.equal(itemset.getItems(), null);
  });

  it("should store items correctly", () => {
    const body = getBasicBody();
    body.range = internals.testrange;
    body.util.toScreen = (time) => {
      return DateUtil.toScreen(
        {
          body: {
            hiddenDates: [],
          },
          range: {
            conversion: () => {
              return { offset: 0, scale: 100 };
            },
          },
        },
        time,
        900,
      );
    };
    const itemset = new ItemSet(body, {});
    itemset.setItems(internals.testitems);
    assert.equal(itemset.getItems().length, 2);
    assert.deepEqual(itemset.getItems(), internals.testitems);
  });

  describe("adding items in the visible range", () => {
    const addInRange = (options) => {
      const body = getBasicBody();
      body.range = internals.testrange;
      body.util.toScreen = () => 0;
      const itemset = new ItemSet(body, options);
      itemset.setItems(internals.testitems);
      return itemset;
    };

    it("should show the item right away without clustering", () => {
      const itemset = addInRange({});
      assert.equal(itemset.items[1].displayed, true);
    });

    it("should leave showing to the redraw with clustering", () => {
      // Showing on add renders and measures each item before it is clustered.
      const itemset = addInRange({ cluster: { maxItems: 1 } });
      assert.equal(itemset.items[1].displayed, false);
    });
  });

  describe("changing templates with setOptions", () => {
    const createItemSet = (options) => {
      const body = getBasicBody();
      body.range = internals.testrange;
      body.util.toScreen = () => 0;
      const itemset = new ItemSet(body, options);
      itemset.setGroups(new DataSet([{ id: "a", content: "Group A" }]));
      itemset.setItems(
        new DataSet([
          {
            id: 1,
            content: "Item 1",
            group: "a",
            start: internals.testrange.start,
            end: internals.testrange.end,
          },
        ]),
      );
      return itemset;
    };

    it("should apply template to the existing items", () => {
      const itemset = createItemSet({});
      const { content } = itemset.items[1].dom;
      assert.equal(content.textContent, "Item 1");

      itemset.setOptions({ template: (item) => `New ${item.content}` });
      assert.equal(content.textContent, "New Item 1");

      itemset.setOptions({ template: undefined });
      assert.equal(content.textContent, "Item 1");
    });

    it("should apply visibleFrameTemplate to the existing items", () => {
      const itemset = createItemSet({ visibleFrameTemplate: () => "Old" });
      const { visibleFrame } = itemset.items[1].dom;
      assert.equal(visibleFrame.textContent, "Old");

      itemset.setOptions({ visibleFrameTemplate: () => "New" });
      assert.equal(visibleFrame.textContent, "New");
    });

    it("should apply groupTemplate to the existing groups", () => {
      const itemset = createItemSet({});
      const { inner } = itemset.groups.a.dom;
      assert.equal(inner.textContent, "Group A");

      itemset.setOptions({ groupTemplate: (group) => `New ${group.content}` });
      assert.equal(inner.textContent, "New Group A");
    });

    it("should not render again if the templates are the same", () => {
      let calls = 0;
      const template = () => String(++calls);
      const groupTemplate = () => String(++calls);
      const itemset = createItemSet({ template, groupTemplate });

      const callsBefore = calls;
      itemset.setOptions({ template, groupTemplate, stack: false });
      assert.equal(calls, callsBefore);
    });
  });
});
