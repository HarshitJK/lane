import { test } from "node:test";
import assert from "node:assert/strict";
import { display, reconcile } from "../src/types.ts";
const assigned = {
  sequence: 4,
  state: "assigned",
  counter: "02",
  clearedThrough: 3,
};
test("public allowlist", () => {
  assert(display.safeParse(assigned).success);
  for (const extra of [
    { id: 1 },
    { counter: "V-19" },
    { items: 6 },
    { counter: undefined },
  ])
    assert(!display.safeParse({ ...assigned, ...extra }).success);
});
test("duplicates, stale snapshots and early changes", () => {
  for (const sequence of [1, 4, 5])
    assert.equal(
      reconcile(assigned, { ...assigned, sequence, counter: "03" }),
      assigned,
    );
});
test("confirmed handoff", () =>
  assert.equal(
    reconcile(assigned, { sequence: 6, clearedThrough: 4, state: "ready" })
      .state,
    "ready",
  ));
