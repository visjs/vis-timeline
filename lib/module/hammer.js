import Hammer from "@egjs/hammerjs";
import PropagatingHammer from "propagating-hammerjs";

import { isEditable } from "../hammerUtil.js";

/**
 * Setup a mock hammer.js object, for unit testing.
 *
 * Inspiration: https://github.com/uber/deck.gl/pull/658
 *
 * @returns {{on: noop, off: noop, destroy: noop, emit: noop, get: get}}
 */
function hammerMock() {
  const noop = () => {};

  return {
    on: noop,
    off: noop,
    destroy: noop,
    emit: noop,

    get() {
      return {
        set: noop,
      };
    },
  };
}

const modifiedHammer = (function () {
  if (typeof window !== "undefined") {
    const OurHammer = window["Hammer"] || Hammer;
    const OurPropagatingHammer = PropagatingHammer(OurHammer);

    return Object.assign(function (element, options) {
      const hammer = new OurPropagatingHammer(element, options);
      hammer.on("hammer.input", (event) => {
        const isMouse = event.pointerType === "mouse";
        const editable = isEditable(event.target);
        if (isMouse && !editable) {
          event.preventDefault();
        }
        if (event.isFirst) {
          // dragging the mouse in an editable element selects its text
          hammer.get("pan").set({ enable: !(isMouse && editable) });
        }
      });
      return hammer;
    }, OurPropagatingHammer);
  } else {
    return function () {
      // hammer.js is only available in a browser, not in node.js. Replacing it with a mock object.
      return hammerMock();
    };
  }
})();

export default modifiedHammer;
