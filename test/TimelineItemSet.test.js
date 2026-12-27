import assert from "node:assert";

import jsdom_global from "jsdom-global";
import { DataSet, DataView } from "vis-data/esnext";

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
        emit: () => {},
        off: () => {},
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

  it("renders clustered items when expanding a collapsed nested group", () => {
    const body = getBasicBody();
    const rangeBody = TestSupport.buildSimpleTimelineRangeBody();
    rangeBody.domProps.scrollTop = 0;
    body.domProps.center.width = rangeBody.dom.center.clientWidth;
    body.range = new Range(rangeBody);
    body.range.setRange(0, 100000);
    body.util.toScreen = (time) =>
      (time - body.range.start) / body.range.getMillisecondsPerPixel();

    const itemset = new ItemSet(body, { cluster: { maxItems: 1 } });
    const groups = new DataSet([
      { id: 1, nestedGroups: [2], showNested: false },
      { id: 2 },
    ]);
    itemset.setGroups(
      new DataView(groups, { filter: (group) => group.visible !== false }),
    );
    itemset.setItems(
      new DataSet([
        { id: 1, group: 2, start: new Date(50000), content: "A" },
        { id: 2, group: 2, start: new Date(51000), content: "B" },
      ]),
    );
    itemset.redraw();
    const foreground = itemset.dom.foreground;
    assert.equal(foreground.querySelector(".vis-item"), null);

    const assertCluster = () => {
      const child = itemset.groups[2];
      const cluster = itemset.items[1].cluster;
      assert.strictEqual(cluster.parent, child);
      assert.strictEqual(itemset.items[2].cluster, cluster);
      assert.strictEqual(cluster.dom.box.parentNode, child.dom.foreground);
      assert.equal(foreground.querySelectorAll(".vis-item").length, 1);
    };
    const toggle = () => {
      itemset.toggleGroupShowNested(itemset.groups[1]);
      itemset.redraw();
    };
    toggle();
    assertCluster();

    body.range.setRange(45000, 55000);
    itemset.redraw();
    assert.equal(foreground.querySelector(".vis-cluster"), null);
    assert.equal(foreground.querySelectorAll(".vis-box").length, 2);

    body.range.setRange(0, 100000);
    itemset.redraw();
    assertCluster();

    toggle();
    assert.equal(foreground.querySelector(".vis-item"), null);
    toggle();
    assertCluster();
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

  describe("update of an item in a visible cluster", () => {
    // jsdom has no layout: a box is as wide as its style says, else 50
    let height;
    let clusterTemplateCalls;
    const layout = {
      clientHeight: () => height,
      offsetHeight: () => height,
      offsetWidth() {
        return height && (parseFloat(this.style.width) || 50);
      },
    };

    beforeEach(() => {
      height = 30;
      clusterTemplateCalls = 0;
      for (const [name, get] of Object.entries(layout)) {
        Object.defineProperty(window.HTMLDivElement.prototype, name, {
          configurable: true,
          get,
        });
      }
    });

    afterEach(() => {
      for (const name of Object.keys(layout)) {
        delete window.HTMLDivElement.prototype[name];
      }
    });

    function createClusteredItemSet(end) {
      const body = getBasicBody();
      body.range = internals.testrange;
      body.domProps.center.width = 900;
      body.range.body.domProps.scrollTop = 0; // makes the group visible
      body.util.toScreen = (time) => (time - start) / 1000;
      const start = new Date(2017, 1, 26, 13, 26, 3, 600);
      const type = end ? "range" : "point";
      const items = new DataSet([
        { id: 1, content: "A", start, end, type },
        { id: 2, content: "B", start, end, type },
      ]);
      const itemset = new ItemSet(body, {
        cluster: { maxItems: 1 },
        template: (item) => {
          if (!item.isCluster) return item.content;
          clusterTemplateCalls++;
          return item.items.map(({ content }) => content).join(", ");
        },
      });
      itemset.setItems(items);
      itemset.redraw();
      assert.equal(itemset.dom.foreground.textContent, "A, B");
      return { items, itemset };
    }

    it("should redraw the cluster", () => {
      const { items, itemset } = createClusteredItemSet();

      items.update({ id: 1, content: "C" });
      itemset.redraw();
      assert.equal(itemset.dom.foreground.textContent, "C, B");
    });

    it("should not redraw the cluster without an update", () => {
      const { itemset } = createClusteredItemSet();
      const { range } = itemset.body;
      const calls = clusterTemplateCalls;

      itemset.redraw();
      range.start += 100;
      range.end += 100;
      itemset.redraw();
      range.start -= 100;
      range.end -= 100;
      assert.equal(clusterTemplateCalls, calls);
    });

    it("should keep the width of a range cluster when it is selected", () => {
      const end = new Date(2017, 1, 26, 13, 36, 3, 600);
      const { itemset } = createClusteredItemSet(end);
      const [cluster] = itemset.clusters;

      cluster.select();
      assert.equal(cluster.dom.box.style.width, "601px");
    });

    it("should measure the content of a range cluster, not its old width", () => {
      const end = new Date(2017, 1, 26, 13, 36, 3, 600);
      const { items, itemset } = createClusteredItemSet(end);
      const [cluster] = itemset.clusters;
      assert.equal(cluster.dom.box.style.width, "601px");

      items.update({ id: 1, content: "C" });
      itemset.redraw();
      assert.equal(cluster.minWidth, 50);
      assert.equal(cluster.dom.box.style.width, "601px");
    });

    it("should measure the cluster again after an update while hidden", () => {
      const { items, itemset } = createClusteredItemSet();
      const [cluster] = itemset.clusters;

      height = 0;
      items.update({ id: 1, content: "C" });
      itemset.redraw();
      assert.deepEqual([cluster.width, cluster.height], [50, 30]);

      height = 40;
      itemset.redraw();
      assert.deepEqual([cluster.width, cluster.height], [50, 40]);
    });
  });
});
