import { type Staff, type Display } from "../types";
export const scenarios = [
  "Busy checkout",
  "All available",
  "All occupied",
  "Later start finishes first",
  "Multiple waiting",
  "Counter closure",
  "Low confidence",
  "Departure",
  "Interruption",
];
export const states = [
  "ready",
  "detecting",
  "processing",
  "waiting",
  "assigned",
  "camera",
  "unavailable",
] as const;
export let scenario = 0;
let seq = Date.now(),
  offline = false;
let publicData: Display = {
  sequence: seq,
  clearedThrough: seq - 1,
  state: "ready",
};
let floor: Staff;
function notify() {
  window.dispatchEvent(new Event("snapshot"));
}
export function show(state: Display["state"]) {
  publicData = {
    state,
    sequence: ++seq,
    clearedThrough: seq - 1,
    ...(state === "assigned" ? { counter: "02" } : {}),
  };
  offline = false;
  notify();
}
export function reset(i: number) {
  scenario = i;
  offline = i === 8;
  const ids = ["01", "02", "03", "04", "05", "06"];
  const counters: Staff["counters"] = ids.map((id, k) => {
    const status =
      i === 1
        ? "Available"
        : i === 2
          ? "Occupied"
          : i === 5 && k === 0
            ? "Closed"
            : (
                [
                  "Occupied",
                  "Occupied",
                  "Available",
                  "Occupied",
                  "Closed",
                  "Out of service",
                ] as const
              )[k];
    return {
      id,
      status,
      startedAt:
        i === 3 && k < 2
          ? ["2026-12-25T09:20:00Z", "2026-12-25T09:24:00Z"][k]
          : undefined,
      occupied: status === "Occupied",
      remaining:
        status === "Occupied"
          ? [235, i === 3 ? 8 : 24, 74, 133, 62, 88][k]
          : null,
      workload: 0,
    };
  });
  const visits: Staff["visits"] = [];
  function add(k: number, status: "Waiting" | "Billing") {
    const j = visits.length;
    visits.push({
      id: "V-" + (1042 + j),
      counter: ids[k],
      items: [36, 7, 14, 9, 18, 5, 22, 10, 8][j] ?? 12,
      confidence: i === 6 || j === 3 ? 0.56 : 0.94,
      duration: [320, 45, 156, 80, 135, 60, 154][j] ?? 98,
      status,
    });
  }
  counters.forEach((c, k) => {
    if (c.occupied) add(k, "Billing");
  });
  if (i !== 1) {
    for (const k of [1, 0, 3, 1, ...(i === 4 ? [1, 0, 3] : [])])
      add(k, "Waiting");
    if (i === 7) visits.at(-1)!.status = "Departed";
    for (const c of counters)
      c.workload = i === 0 ? [135, 234, 0, 60, 0, 0][ids.indexOf(c.id)] : null;
  }
  floor = { sequence: ++seq, counters, visits, served: 128, camera: true };
  notify();
}
reset(0);
type Body = {
  sequence: number;
  customer_id: string;
  counter: string;
  items: number;
  status: "Available" | "Closed";
};
export async function handle(path: string, input: unknown) {
  await new Promise((r) => setTimeout(r, 120));
  if (path === "/auth/session")
    return sessionStorage.demo ? { name: "Demo operator" } : null;
  if (path === "/auth/login") {
    sessionStorage.demo = "1";
    return { name: "Demo operator" };
  }
  if (path === "/auth/logout") {
    sessionStorage.removeItem("demo");
    return null;
  }
  if (offline) throw Error("Simulated interruption");
  if (path === "/display") return structuredClone(publicData);
  if (path === "/counters") return structuredClone(floor);
  if (path.startsWith("/analytics"))
    return (await import("./reports")).report(path);
  const [, group, key, op] = path.split("/"),
    body = input as Body;
  const v = floor.visits.find((x) => x.id === (body?.customer_id ?? key)),
    c = floor.counters.find(
      (x) => x.id === (group === "counters" ? key : v?.counter),
    );
  if (!body) return structuredClone(c && group === "counters" ? c : v);
  if (body.sequence !== floor.sequence) throw Error("Queue changed.");
  if (op === "status" && c) {
    if (floor.visits.some((x) => x.counter === key && x.status === "Billing"))
      throw Error("Complete active billing first.");
    c.status = body.status;
  } else if (v) {
    if (op === "quantity") v.items = body.items;
    if (op === "reassign") v.counter = body.counter;
    if (op === "start" && c) {
      v.status = "Billing";
      c.status = "Occupied";
      c.occupied = true;
      c.remaining = null;
    }
    if (op === "complete" || group === "events") {
      if (v.status === "Billing" && c) {
        c.startedAt = undefined;
        c.status = "Available";
        c.occupied = false;
        c.remaining = null;
      }
      v.status = op === "complete" ? "Served" : "Departed";
      if (op === "complete") floor.served++;
    }
  }
  if (c) c.workload = null;
  floor.sequence = ++seq;
  notify();
  return null;
}
