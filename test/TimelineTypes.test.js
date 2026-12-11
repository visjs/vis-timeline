import assert from "node:assert";

import ts from "typescript";

describe("Timeline types", () => {
  it("should accept custom time markers with optional IDs and editability", function () {
    this.timeout(10000);
    const program = ts.createProgram(["test/types/Timeline.ts"], {
      module: ts.ModuleKind.NodeNext,
      noEmit: true,
      strict: true,
      skipLibCheck: true,
      types: [],
    });
    const diagnostics = ts.getPreEmitDiagnostics(program);

    assert.deepStrictEqual(
      diagnostics.map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      ),
      [],
    );
  });
});
