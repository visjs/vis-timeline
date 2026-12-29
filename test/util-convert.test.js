import moment from "moment";
import { describe, it } from "vitest";

import util from "../lib/util.js";

var ASPDateRegex = /^\/?Date\((-?\d+)/i;

describe("util", function () {
  describe("convert", function () {
    it("handles null", function ({ expect }) {
      expect(util.convert(null)).toBe(null);
    });

    it("handles undefined", function ({ expect }) {
      expect(util.convert(undefined)).toBe(undefined);
    });

    it("undefined type returns original object", function ({ expect }) {
      expect(util.convert({})).toStrictEqual({});
    });

    it("non-string type throws", function ({ expect }) {
      expect(function () {
        util.convert({}, {});
      }).toThrow(Error);
    });

    it("converts to boolean", function ({ expect }) {
      expect(util.convert({}, "boolean")).toBe(true);
    });

    it("converts to number", function ({ expect }) {
      expect(typeof util.convert("1198908717056", "number")).toBe("number");
    });

    it("converts to String", function ({ expect }) {
      expect(typeof util.convert({}, "string")).toBe("string");
    });

    it("converts to Date from Number", function ({ expect }) {
      const d1 = util.convert(1198908717056, "Date");
      expect(d1).toBeInstanceOf(Date);
      expect(isNaN(d1.valueOf())).toBe(false);
    });

    it("converts to Date from epoch int stored as String", function ({
      expect,
    }) {
      const d1 = util.convert("1198908717056", "Date");
      expect(d1).toBeInstanceOf(Date);
      expect(isNaN(d1.valueOf())).toBe(false);
    });

    it("converting epoch int stored as String === epoch int stored as int", function ({
      expect,
    }) {
      const d1 = util.convert("1198908717056", "Date");
      const d2 = util.convert(1198908717056, "Date");
      expect(d1.valueOf()).toBe(d2.valueOf());
    });

    it("converts ISO dates to midnight in local TZ", function ({ expect }) {
      const dateISO = util.convert("2020-04-20", "Date");
      const dttmISO = util.convert("2020-04-20T00:00:00", "Date");

      expect(dateISO).toBeInstanceOf(Date);
      expect(dttmISO).toBeInstanceOf(Date);

      expect(isNaN(dateISO.valueOf())).toBe(false);
      expect(isNaN(dttmISO.valueOf())).toBe(false);

      expect(dateISO.valueOf()).toBe(dttmISO.valueOf());
    });

    it("converts to Date from Moment", function ({ expect }) {
      expect(util.convert(new moment(), "Date")).toBeInstanceOf(Date);
    });

    it("throws when converting unknown object to Date", function ({ expect }) {
      expect(function () {
        util.convert({}, "Date");
      }).toThrow(TypeError);
    });

    it("converts to Moment from Number", function ({ expect }) {
      expect(util.convert(1198908717056, "Moment")).toBeInstanceOf(moment);
    });

    it("converts to Moment from String", function ({ expect }) {
      expect(util.convert("2007-12-29T06:11:57.056Z", "Moment")).toBeInstanceOf(
        moment,
      );
    });

    it("converts to Moment from Date", function ({ expect }) {
      expect(util.convert(new Date(), "Moment")).toBeInstanceOf(moment);
    });

    it("converts to Moment from Moment", function ({ expect }) {
      expect(util.convert(new moment(), "Moment")).toBeInstanceOf(moment);
    });

    it("throws when converting unknown object to Moment", function ({
      expect,
    }) {
      expect(function () {
        util.convert({}, "Moment");
      }).toThrow(TypeError);
    });

    it("converts to ISODate from Number", function ({ expect }) {
      expect(util.convert(1198908717056, "ISODate")).toBeInstanceOf(Date);
    });

    it("converts to ISODate from String", function ({ expect }) {
      expect(typeof util.convert("1995-01-01", "ISODate")).toBe("string");
    });

    it("converts to ISODate from Date - Throws a deprecation warning", function ({
      expect,
    }) {
      expect(typeof util.convert(new Date(), "ISODate")).toBe("string");
    });

    it("converts to ISODate from Moment", function ({ expect }) {
      expect(typeof util.convert(new moment(), "ISODate")).toBe("string");
    });

    it("throws when converting unknown object to ISODate", function ({
      expect,
    }) {
      expect(function () {
        util.convert({}, "ISODate");
      }).toThrow(Error);
    });

    it("converts to ASPDate from Number", function ({ expect }) {
      expect(ASPDateRegex.test(util.convert(1198908717056, "ASPDate"))).toBe(
        true,
      );
    });

    it("converts to ASPDate from String", function ({ expect }) {
      expect(ASPDateRegex.test(util.convert("1995-01-01", "ASPDate"))).toBe(
        true,
      );
    });

    it("converts to ASPDate from Date", function ({ expect }) {
      expect(ASPDateRegex.test(util.convert(new Date(), "ASPDate"))).toBe(true);
    });

    it("converts to ASPDate from ASPDate", function ({ expect }) {
      expect(
        ASPDateRegex.test(util.convert("/Date(12344444)/", "ASPDate")),
      ).toBe(true);
    });

    it("converts to ASPDate from Moment", function ({ expect }) {
      expect(ASPDateRegex.test(util.convert(new moment(), "ASPDate"))).toBe(
        true,
      );
    });

    it("throws when converting unknown object to ASPDate", function ({
      expect,
    }) {
      expect(function () {
        util.convert({}, "ASPDate");
      }).toThrow(Error);
    });

    it("throws when converting unknown type", function ({ expect }) {
      expect(function () {
        util.convert({}, "UnknownType");
      }).toThrow(Error);
    });
  });
});
