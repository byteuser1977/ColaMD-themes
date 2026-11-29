/**
 * 构建后校验运行时要用的静态资源是否随 dist 一起产出。
 *
 * DSH 插件在运行期通过 readFileSync 读取 dist/templates/slides.css；dist 缺
 * 这份文件时幻灯片会静默退化成兜底渲染（页标题落到浏览器默认字体）。这里把
 * 问题提前到构建阶段，本地构建与 prepack 都会直接失败。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const required = ["dist/dsh-plugin.js", "dist/dsh-preview.js", "dist/templates/slides.css"];

const missing = required.filter((rel) => {
  try {
    return fs.statSync(path.join(root, rel)).size === 0;
  } catch {
    return true;
  }
});

if (missing.length > 0) {
  console.error(`[check-dist] 缺少运行时资源：\n${missing.map((rel) => `  - ${rel}`).join("\n")}`);
  console.error("[check-dist] 请运行 npm run build（tsc 后会把 src/templates 拷进 dist/templates）");
  process.exit(1);
}

console.log(`[check-dist] ${required.length} 个运行时资源就位`);
