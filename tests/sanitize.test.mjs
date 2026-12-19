import test from "node:test";
import assert from "node:assert/strict";
import { isSafeUrl, sanitizeBlockHtml } from "../dist/html-sanitize.js";
import { isPrivateAddress } from "../dist/net-guard.js";

test("isSafeUrl enforces protocol whitelist", () => {
  assert.equal(isSafeUrl("https://example.com/a", false), true);
  assert.equal(isSafeUrl("mailto:a@example.com", false), true);
  assert.equal(isSafeUrl("javascript:alert(1)", false), false);
  assert.equal(isSafeUrl("java\nscript:alert(1)", false), false);
  assert.equal(isSafeUrl("data:image/png;base64,AAA", true), true);
  assert.equal(isSafeUrl("data:image/png;base64,AAA", false), false);
  assert.equal(isSafeUrl("data:text/html,<script>", true), false);
});

test("sanitizeBlockHtml drops scripts and event handlers while keeping safe tags", () => {
  const out = sanitizeBlockHtml('<div onclick="x()">ok<script>alert(1)</script><img src="https://example.com/a.png" onerror="y()"><br></div>');
  assert.ok(!out.includes("<script"));
  assert.ok(!out.includes("onclick"));
  assert.ok(!out.includes("onerror"));
  assert.ok(out.includes("<br"));
  assert.ok(out.includes("https://example.com/a.png"));
});

test("net guard blocks private v4/v6 and mapped addresses", () => {
  assert.equal(isPrivateAddress("127.0.0.1"), true);
  assert.equal(isPrivateAddress("10.1.2.3"), true);
  assert.equal(isPrivateAddress("192.168.1.5"), true);
  assert.equal(isPrivateAddress("::1"), true);
  assert.equal(isPrivateAddress("::ffff:127.0.0.1"), true);
  assert.equal(isPrivateAddress("8.8.8.8"), false);
});
