import { afterEach, beforeEach, describe, it } from "vitest";

import Activator from "../lib/shared/Activator.js";

describe("Activator", function () {
  let div1;
  let div2;

  beforeEach(function () {
    document.body.innerHTML = '<div id="id1"></div><div id="id2"></div>';
    div1 = document.getElementById("id1");
    div2 = document.getElementById("id2");
  });

  afterEach(function () {
    document.body.innerHTML = "";
  });

  it("should activate only one at time", function ({ expect }) {
    const a1 = new Activator(div1);
    const a2 = new Activator(div2);
    a1.activate();
    expect(div1.classList.contains("vis-active")).toBe(true);
    expect(div2.classList.contains("vis-active")).toBe(false);
    a2.activate();
    expect(div1.classList.contains("vis-active")).toBe(false);
    expect(div2.classList.contains("vis-active")).toBe(true);
  });

  it("should not throw on activate after destroying another activator", function ({
    expect,
  }) {
    const a1 = new Activator(div1);
    const a2 = new Activator(div2);
    a1.activate();
    a1.destroy();
    a2.activate();
    expect(div2.classList.contains("vis-active")).toBe(true);
  });
});
