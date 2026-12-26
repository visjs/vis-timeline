import { Graph2d, Timeline } from "../../types/index.js";

const container = document.createElement("div");
const timeline = new Timeline(container, []);
timeline.addCustomTime(new Date());
timeline.setCustomTimeMarker("Default marker");
timeline.setCustomTimeMarker("Editable default marker", undefined, true);
timeline.addCustomTime(new Date(), "marker");
timeline.setCustomTimeMarker("Named marker", "marker");
timeline.setCustomTimeMarker("Editable marker", "marker", true);
timeline.addCustomTime(new Date(), 0);
timeline.addCustomTime(new Date(), "fixed", { editable: false });
timeline.setCustomTimeMarker("Numeric marker", 0);
timeline.setCustomTimeMarker("Read-only marker", 0, false) satisfies void;

const graph = new Graph2d(container, []);
graph.setCustomTimeMarker("Default marker");
graph.setCustomTimeMarker("Editable marker", "marker", true);
graph.setCustomTimeMarker("Read-only marker", 0, false) satisfies void;

new Timeline(container, [], {
  timeAxis: {
    className: (date, scale, step) => {
      date satisfies Date;
      scale satisfies string;
      step satisfies number;
      return date.getTime() > 0 ? "after-cutoff" : undefined;
    },
  },
});
timeline.setOptions({ timeAxis: { className: null } });
new Graph2d(container, [], {
  timeAxis: {
    scale: "day",
    step: 1,
    className: () => null,
  },
});

// @ts-expect-error timeAxis.className must be a function or null.
new Timeline(container, [], { timeAxis: { className: "invalid" } });
// @ts-expect-error timeAxis.className must return a string, null, or undefined.
new Timeline(container, [], { timeAxis: { className: () => 42 } });

// @ts-expect-error A marker title is required.
timeline.setCustomTimeMarker();
// @ts-expect-error A marker title must be a string.
timeline.setCustomTimeMarker(1);
// @ts-expect-error An ID must be a string or number.
timeline.setCustomTimeMarker("Marker", true);
// @ts-expect-error Editability must be a boolean.
timeline.setCustomTimeMarker("Marker", "marker", "true");
// @ts-expect-error Setting a marker does not return its ID.
timeline.setCustomTimeMarker("Marker") satisfies string;
