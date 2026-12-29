import ts from "typescript";
import { describe, it } from "vitest";

describe("Timeline types", function () {
  it("should accept custom time markers with optional IDs and editability", function ({
    expect,
  }) {
    const program = ts.createProgram(["test/types/Timeline.ts"], {
      module: ts.ModuleKind.NodeNext,
      noEmit: true,
      strict: true,
      skipLibCheck: true,
      types: [],
    });
    const diagnostics = ts.getPreEmitDiagnostics(program);

    expect(
      diagnostics.map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      ),
    ).toStrictEqual([]);
  }, 10000);
});
