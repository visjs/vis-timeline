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

  describe("stacking subgroups", () => {
    const createItemSet = (order) => {
      const body = getBasicBody();
      body.domProps.centerContainer.height = 600;
      body.range = { body, start: 0, end: 1000 };
      body.util.toScreen = (time) => Number(time) - body.range.start;

      const itemset = new ItemSet(body, {
        stack: true,
        stackSubgroups: true,
        order,
      });
      itemset.setGroups(new DataSet([{ id: "room", subgroupStack: true }]));

      // jsdom does not measure the group width.
      Object.defineProperty(itemset.groups.room.dom.foreground, "offsetWidth", {
        value: 1000,
      });

      // Load the data before the window moves to the bookings.
      const bookings = [];
      for (const subgroup of ["a", "b"]) {
        for (const [suffix, type] of [
          ["band", "background"],
          ["first", "range"],
          ["second", "range"],
        ]) {
          bookings.push({
            id: subgroup + "-" + suffix,
            group: "room",
            subgroup,
            type,
            start: new Date(2100),
            end: new Date(2500),
            content: suffix,
          });
        }
      }
      itemset.setItems(new DataSet(bookings));
      body.range.start = 2000;
      body.range.end = 3000;
      return itemset;
    };

    it("should stack newly visible subgroups on the first draw with a custom order", () => {
      const itemset = createItemSet((a, b) => b.id.localeCompare(a.id));
      itemset.redraw();

      const { a, b } = itemset.groups.room.subgroups;
      assert.ok(
        a.height > 0 && b.top >= a.top + a.height,
        "subgroup bands must not overlap",
      );
      assert.ok(itemset.items["a-second"].top < itemset.items["a-first"].top);
    });

    it("should keep the stacked band height when redrawing unchanged bookings", () => {
      const itemset = createItemSet();
      itemset.redraw();
      const band = itemset.items["a-band"].dom.box;
      const bookings = itemset.getItems();
      const secondBooking = bookings.get("a-second");
      const stackedHeight = parseFloat(band.style.height);
      bookings.remove(secondBooking.id);
      assert.ok(parseFloat(band.style.height) < stackedHeight);
      bookings.add(secondBooking);
      assert.equal(parseFloat(band.style.height), stackedHeight);

      itemset.redraw();
      assert.equal(
        parseFloat(band.style.height),
        stackedHeight,
        "the background band must still cover both booking rows",
      );
    });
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
});
