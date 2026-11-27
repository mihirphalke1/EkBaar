// Formats edited TS/TSX/CSS/JSON files with prettier if it is installed.
// Never fails the tool call: any error is swallowed.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  try {
    const data = JSON.parse(input || "{}");
    const file = data?.tool_input?.file_path;
    if (!file || !/\.(ts|tsx|css|json|md)$/.test(file)) return;
    if (!existsSync("node_modules/.bin/prettier")) return;
    execFileSync("node_modules/.bin/prettier", ["--write", file], { stdio: "ignore" });
  } catch {
    /* ignore */
  }
});
