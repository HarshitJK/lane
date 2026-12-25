import { z } from "zod";
const n = z.number().nonnegative(),
  count = n.int(),
  id = z.string().regex(/^[\w-]{1,64}$/);
export const version = { sequence: count };
export const display = z
  .strictObject({
    ...version,
    clearedThrough: count,
    state: z.enum([
      "ready",
      "detecting",
      "processing",
      "waiting",
      "camera",
      "unavailable",
      "assigned",
    ]),
    counter: z
      .string()
      .regex(/^\d{1,4}$/)
      .optional(),
    direction: z.enum(["left", "right"]).optional(),
  })
  .refine((d) => d.state !== "assigned" || !!d.counter);
export type Display = z.infer<typeof display>;
export const counter = z.object({
  id,
  status: z.enum(["Available", "Occupied", "Closed", "Out of service"]),
  startedAt: z.iso.datetime().optional(),
  occupied: z.boolean().nullable(),
  remaining: n.nullable(),
  workload: n.nullable(),
});
export const visit = z.object({
  id,
  counter: id.nullable(),
  items: count.nullable(),
  confidence: n.max(1).nullable(),
  duration: n.nullable(),
  status: z.enum(["Waiting", "Billing", "Served", "Departed"]),
});
export const staff = z.object({
  ...version,
  counters: z.array(counter),
  visits: z.array(visit),
  served: count,
  camera: z.boolean().nullable(),
});
export type Staff = z.infer<typeof staff>;
export const session = z.object({ name: z.string().min(1) });
export type Action =
  | { kind: "start" | "complete" | "depart" | "open" | "close"; id: string }
  | { kind: "correct"; id: string; items: number }
  | { kind: "reassign"; id: string; counter: string };
export function reconcile<T extends { sequence: number }>(
  old: T | undefined,
  next: T,
): T {
  if (!old) return next;
  if (next.sequence <= old.sequence) return old;
  if (
    "state" in old &&
    old.state === "assigned" &&
    "clearedThrough" in next &&
    Number(next.clearedThrough) < old.sequence
  )
    return old;
  return next;
}
