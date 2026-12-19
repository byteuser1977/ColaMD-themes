import test from "node:test";
import assert from "node:assert/strict";
import {
  SUPPORTED_CONTRACT,
  SUPPORTED_CONTRACTS,
  compareColamdVersions,
  getColamdCompat,
  formatColamdCompat,
} from "../dist/compat.js";

test("contract anchors at 2.8.5 and keeps 2.8.x compatibility range", () => {
  assert.equal(SUPPORTED_CONTRACT, "2.8.5");
  for (const version of ["2.8.0", "2.8.1", "2.8.2", "2.8.3", "2.8.4", "2.8.5"]) {
    assert.ok(SUPPORTED_CONTRACTS.includes(version), `missing ${version}`);
  }
});

test("compareColamdVersions handles rc suffixes", () => {
  assert.ok(compareColamdVersions("2.8.5", "2.8.4") > 0);
  assert.ok(compareColamdVersions("2.8.5-rc.1", "2.8.5") < 0);
  assert.equal(compareColamdVersions("2.8.5", "2.8.5"), 0);
});

test("installed colamd contract exposes all live variables", () => {
  const compat = getColamdCompat();
  assert.notEqual(compat.status, "not-installed");
  assert.deepEqual(compat.missingLiveVariables, []);
  assert.ok(formatColamdCompat(compat).includes("契约"));
});
