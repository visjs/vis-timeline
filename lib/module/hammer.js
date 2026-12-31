import Hammer from "@egjs/hammerjs";
import PropagatingHammer from "propagating-hammerjs";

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

/**
 * Some tablets report a pen leaving proximity without a pointerup or
 * pointercancel. Finish the input in Hammer so the next drag starts fresh.
 *
 * @param {Hammer} Hammer The propagating Hammer constructor.
 * @returns {Hammer} A constructor with pen exit handling for pointer input.
 */
function withPenExit(Hammer) {
  if (
    !window.PointerEvent ||
    typeof Hammer.PointerEventInput !== "function" ||
    Hammer.defaults?.inputClass
  ) {
    return Hammer;
  }

  class PenInput extends Hammer.PointerEventInput {
    constructor(manager, callback) {
      super(manager, callback);
      manager.on("hammer.input", ({ eventType, pointerType, isFinal }) => {
        if (pointerType === "pen" && eventType === Hammer.INPUT_START) {
          this.doc = manager.element.ownerDocument;
          this.doc.addEventListener("pointerout", this);
          this.doc.documentElement.addEventListener("pointerleave", this);
        }
        if (isFinal) this.stopWatching();
      });
    }

    handleEvent(event) {
      if (event.pointerType === "pen" && event.relatedTarget === null) {
        // Hammer ignores unknown pointer IDs. Keep the cancellation local
        // so page listeners receive only the original pointer events.
        this.handler(new PointerEvent("pointercancel", event));
      }
    }

    stopWatching() {
      if (!this.doc) return;
      this.doc.removeEventListener("pointerout", this);
      this.doc.documentElement.removeEventListener("pointerleave", this);
      this.doc = null;
    }

    destroy() {
      this.stopWatching();
      super.destroy();
    }
  }

  function TimelineHammer(element, options) {
    return new Hammer(element, { inputClass: PenInput, ...options });
  }
  return Object.assign(TimelineHammer, Hammer);
}

const modifiedHammer = (function () {
  if (typeof window !== "undefined") {
    const OurHammer = window["Hammer"] || Hammer;
    return withPenExit(
      PropagatingHammer(OurHammer, {
        preventDefault: "mouse",
      }),
    );
  } else {
    return function () {
      // hammer.js is only available in a browser, not in node.js. Replacing it with a mock object.
      return hammerMock();
    };
  }
})();

export default modifiedHammer;
