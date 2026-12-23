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

  describe("selecting with the shift key", () => {
    const at = (ms) => new Date(internals.testrange.start + ms);

    /**
     * Create an item set with two clusters (1, 2 and 5, 6) and the items 3, 4
     * in between, then click on the given elements with the shift key pressed.
     * @param {object} options
     * @param {Array.<Function>} getClicked - Get what to click on.
     * @returns {Array} The ids of the selected items, clusters are replaced by
     * the ids of the items they consist of.
     */
    const shiftClick = (options, ...getClicked) => {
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
      assert.equal(itemset.clusters.length, 2);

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

    it("should select the cluster and the items in it", () => {
      assert.deepEqual(shiftClick({}, clusterOf(1)), [[1, 2], 1, 2]);
    });

    it("should not select the cluster twice", () => {
      assert.deepEqual(shiftClick({}, clusterOf(1), clusterOf(1)), [
        [1, 2],
        1,
        2,
      ]);
    });

    it("should select everything between an item and a cluster", () => {
      assert.deepEqual(shiftClick({}, item(3), clusterOf(5)), [
        [5, 6],
        3,
        4,
        5,
        6,
      ]);
    });

    it("should select everything between a cluster and an item", () => {
      assert.deepEqual(shiftClick({}, clusterOf(1), item(4)), [
        [1, 2],
        1,
        2,
        3,
        4,
      ]);
    });

    it("should stay in the group with multiselectPerGroup", () => {
      const options = { multiselectPerGroup: true };
      assert.deepEqual(shiftClick(options, item(3), clusterOf(1)), [
        [1, 2],
        1,
        2,
        3,
      ]);
      assert.deepEqual(shiftClick(options, item(3), clusterOf(5)), [3]);
    });
  });
});
