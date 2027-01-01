import { DataSet } from "vis-data/esnext";
import { afterEach, beforeAll, beforeEach, describe, it } from "vitest";

import ItemSet from "../lib/timeline/component/ItemSet.js";
import * as DateUtil from "../lib/timeline/DateUtil.js";
import Range from "../lib/timeline/Range.js";
import util from "../lib/util.js";
import TestSupport from "./TestSupport.js";

const internals = {};

describe("Timeline ItemSet", function () {
  beforeAll(function () {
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

  function getBasicBody() {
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
        on: function () {
          return {};
        },
        off: function () {},
        emit: function () {},
      },
      util: {},
      xss: util.xss,
    };
    return body;
  }

  it("should initialise with minimal data", function ({ expect }) {
    const body = getBasicBody();
    const itemset = new ItemSet(body, {});
    expect(itemset).toBeTruthy();
  });

  it("should redraw() and have the right classNames", function ({ expect }) {
    const body = getBasicBody();
    body.range = internals.testrange;
    const itemset = new ItemSet(body, {});
    itemset.redraw();
    expect(itemset.dom.frame.className).toBe("vis-itemset");
    expect(itemset.dom.background.className).toBe("vis-background");
    expect(itemset.dom.foreground.className).toBe("vis-foreground");
    expect(itemset.dom.axis.className).toBe("vis-axis");
    expect(itemset.dom.labelSet.className).toBe("vis-labelset");
  });

  it("should start with no items", function ({ expect }) {
    const body = getBasicBody();
    const itemset = new ItemSet(body, {});
    expect(itemset.getItems()).toBeNull();
  });

  it("should store items correctly", function ({ expect }) {
    const body = getBasicBody();
    body.range = internals.testrange;
    body.util.toScreen = function (time) {
      return DateUtil.toScreen(
        {
          body: {
            hiddenDates: [],
          },
          range: {
            conversion: function () {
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
    expect(itemset.getItems().length).toBe(2);
    expect(itemset.getItems()).toEqual(internals.testitems);
  });

  describe("adding items from events", function () {
    let itemset;
    let added;
    let itemElement;
    let child;

    beforeEach(function () {
      const body = getBasicBody();
      body.util.toTime = function (x) {
        return new Date(x);
      };
      body.util.getScale = function () {
        return "millisecond";
      };
      body.util.getStep = function () {
        return 1;
      };
      added = [];
      itemset = new ItemSet(body, {
        editable: true,
        snap: null,
        onAdd(item, callback) {
          added.push(item);
          callback(null);
        },
      });
      itemset.setItems(new DataSet());
      itemElement = document.createElement("div");
      itemElement["vis-item"] = { id: 1 };
      child = document.createElement("span");
      itemElement.appendChild(child);
    });

    afterEach(function () {
      itemset.destroy();
    });

    it("should not add on a double tap on an item or its descendants", function ({
      expect,
    }) {
      for (const target of [itemElement, child]) {
        itemset._onAddItem({ type: "doubletap", target, center: { x: 100 } });
      }
      expect(added.length).toBe(0);
    });

    it("should add on a double tap in empty space", function ({ expect }) {
      itemset._onAddItem({
        type: "doubletap",
        target: itemset.dom.foreground,
        center: { x: 100 },
      });
      expect(added.length).toBe(1);
      expect(added[0].content).toBe("new item");
      expect(added[0].start.valueOf()).toBe(100);
    });

    it("should still add when dropping onto an existing item", function ({
      expect,
    }) {
      itemset._onAddItem({
        type: "drop",
        target: child,
        center: { x: 100 },
        dataTransfer: {
          getData: function () {
            return JSON.stringify({ id: 2, content: "dropped item" });
          },
        },
      });
      expect(added.length).toBe(1);
      expect(added[0].id).toBe(2);
      expect(added[0].content).toBe("dropped item");
      expect(added[0].start.valueOf()).toBe(100);
    });
  });

  describe("adding items in the visible range", function () {
    function addInRange(options) {
      const body = getBasicBody();
      body.range = internals.testrange;
      body.util.toScreen = function () {
        return 0;
      };
      const itemset = new ItemSet(body, options);
      itemset.setItems(internals.testitems);
      return itemset;
    }

    it("should show the item right away without clustering", function ({
      expect,
    }) {
      const itemset = addInRange({});
      expect(itemset.items[1].displayed).toBe(true);
    });

    it("should leave showing to the redraw with clustering", function ({
      expect,
    }) {
      // Showing on add renders and measures each item before it is clustered.
      const itemset = addInRange({ cluster: { maxItems: 1 } });
      expect(itemset.items[1].displayed).toBe(false);
    });
  });

  describe("update of an item in a visible cluster", function () {
    // happy-dom has no layout: a box is as wide as its style says, else 50
    let height;
    let clusterTemplateCalls;
    const layout = {
      clientHeight: function () {
        return height;
      },
      offsetHeight: function () {
        return height;
      },
      offsetWidth() {
        return height && (parseFloat(this.style.width) || 50);
      },
    };

    beforeEach(function () {
      height = 30;
      clusterTemplateCalls = 0;
      for (const [name, get] of Object.entries(layout)) {
        Object.defineProperty(window.HTMLDivElement.prototype, name, {
          configurable: true,
          get,
        });
      }
    });

    afterEach(function () {
      for (const name of Object.keys(layout)) {
        delete window.HTMLDivElement.prototype[name];
      }
    });

    function createClusteredItemSet(expect, end) {
      const body = getBasicBody();
      body.range = internals.testrange;
      body.domProps.center.width = 900;
      body.range.body.domProps.scrollTop = 0; // makes the group visible
      body.util.toScreen = function (time) {
        return (time - start) / 1000;
      };
      const start = new Date(2017, 1, 26, 13, 26, 3, 600);
      const type = end ? "range" : "point";
      const items = new DataSet([
        { id: 1, content: "A", start, end, type },
        { id: 2, content: "B", start, end, type },
      ]);
      const itemset = new ItemSet(body, {
        cluster: { maxItems: 1 },
        template: function (item) {
          if (!item.isCluster) return item.content;
          clusterTemplateCalls++;
          return item.items
            .map(function ({ content }) {
              return content;
            })
            .join(", ");
        },
      });
      itemset.setItems(items);
      itemset.redraw();
      expect(itemset.dom.foreground.textContent).toBe("A, B");
      return { items, itemset };
    }

    it("should redraw the cluster", function ({ expect }) {
      const { items, itemset } = createClusteredItemSet(expect);

      items.update({ id: 1, content: "C" });
      itemset.redraw();
      expect(itemset.dom.foreground.textContent).toBe("C, B");
    });

    it("should not redraw the cluster without an update", function ({
      expect,
    }) {
      const { itemset } = createClusteredItemSet(expect);
      const { range } = itemset.body;
      const calls = clusterTemplateCalls;

      itemset.redraw();
      range.start += 100;
      range.end += 100;
      itemset.redraw();
      range.start -= 100;
      range.end -= 100;
      expect(clusterTemplateCalls).toBe(calls);
    });

    it("should keep the width of a range cluster when it is selected", function ({
      expect,
    }) {
      const end = new Date(2017, 1, 26, 13, 36, 3, 600);
      const { itemset } = createClusteredItemSet(expect, end);
      const [cluster] = itemset.clusters;

      cluster.select();
      expect(cluster.dom.box.style.width).toBe("601px");
    });

    it("should measure the content of a range cluster, not its old width", function ({
      expect,
    }) {
      const end = new Date(2017, 1, 26, 13, 36, 3, 600);
      const { items, itemset } = createClusteredItemSet(expect, end);
      const [cluster] = itemset.clusters;
      expect(cluster.dom.box.style.width).toBe("601px");

      items.update({ id: 1, content: "C" });
      itemset.redraw();
      expect(cluster.minWidth).toBe(50);
      expect(cluster.dom.box.style.width).toBe("601px");
    });

    it("should measure the cluster again after an update while hidden", function ({
      expect,
    }) {
      const { items, itemset } = createClusteredItemSet(expect);
      const [cluster] = itemset.clusters;

      height = 0;
      items.update({ id: 1, content: "C" });
      itemset.redraw();
      expect([cluster.width, cluster.height]).toEqual([50, 30]);

      height = 40;
      itemset.redraw();
      expect([cluster.width, cluster.height]).toEqual([50, 40]);
    });
  });

  describe("selecting with the shift key", function () {
    const at = (ms) => new Date(internals.testrange.start + ms);

    /**
     * Create an item set with two clusters (1, 2 and 5, 6) and the items 3, 4
     * in between, then click on the given elements with the shift key pressed.
     * @param {Function} expect
     * @param {object} options
     * @param {Array.<Function>} getClicked - Get what to click on.
     * @returns {Array} The ids of the selected items, clusters are replaced by
     * the ids of the items they consist of.
     */
    const shiftClick = (expect, options, ...getClicked) => {
      const body = getBasicBody();
      body.domProps.center.width = 500;
      body.range = internals.testrange;
      body.util.toScreen = (time) => time - internals.testrange.start;
      const itemset = new ItemSet(body, {
        cluster: { maxItems: 1 },
        multiselect: true,
        ...options,
      });
      itemset.setGroups(new DataSet([{ id: "a" }, { id: "b" }]));
      itemset.setItems(
        new DataSet([
          { id: 1, group: "a", content: "1", type: "point", start: at(100) },
          { id: 2, group: "a", content: "2", type: "point", start: at(101) },
          { id: 3, group: "a", content: "3", type: "point", start: at(400) },
          { id: 4, group: "b", content: "4", type: "point", start: at(500) },
          { id: 5, group: "b", content: "5", type: "point", start: at(800) },
          { id: 6, group: "b", content: "6", type: "point", start: at(801) },
        ]),
      );
      itemset.redraw();
      expect(itemset.clusters.length).toBe(2);

      for (const getItem of getClicked) {
        itemset._onSelectItem({
          srcEvent: { shiftKey: true },
          target: { "vis-item": getItem(itemset) },
        });
      }

      return itemset
        .getSelection()
        .map((id) => itemset.getItemById(id))
        .map((item) =>
          item.isCluster ? item.data.items.map(({ id }) => id) : item.id,
        );
    };

    const item = (id) => (itemset) => itemset.items[id];
    const clusterOf = (id) => (itemset) => itemset.items[id].cluster;

    it("should select the cluster and the items in it", function ({ expect }) {
      expect(shiftClick(expect, {}, clusterOf(1))).toEqual([[1, 2], 1, 2]);
    });

    it("should not select the cluster twice", function ({ expect }) {
      expect(shiftClick(expect, {}, clusterOf(1), clusterOf(1))).toEqual([
        [1, 2],
        1,
        2,
      ]);
    });

    it("should select everything between an item and a cluster", function ({
      expect,
    }) {
      expect(shiftClick(expect, {}, item(3), clusterOf(5))).toEqual([
        [5, 6],
        3,
        4,
        5,
        6,
      ]);
    });

    it("should select everything between a cluster and an item", function ({
      expect,
    }) {
      expect(shiftClick(expect, {}, clusterOf(1), item(4))).toEqual([
        [1, 2],
        1,
        2,
        3,
        4,
      ]);
    });

    it("should stay in the group with multiselectPerGroup", function ({
      expect,
    }) {
      const options = { multiselectPerGroup: true };
      expect(shiftClick(expect, options, item(3), clusterOf(1))).toEqual([
        [1, 2],
        1,
        2,
        3,
      ]);
      expect(shiftClick(expect, options, item(3), clusterOf(5))).toEqual([3]);
    });
  });
});
