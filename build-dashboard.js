import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(__dirname, "public", "dashboard.html");
const outputPath = path.join(__dirname, "dashboard-html.js");

const html = fs.readFileSync(htmlPath, "utf8");
const escaped = html
  .replace(/\\/g, "\\\\")
  .replace(/`/g, "\\`")
  .replace(/\$/g, "\\$")
  .replace(/\${/g, "\\${");

const content = `// Auto-generated from public/dashboard.html - DO NOT EDIT DIRECTLY
export const DASHBOARD_HTML = \`${escaped}\`;
`;

fs.writeFileSync(outputPath, content);
console.log("Generated dashboard-html.js");