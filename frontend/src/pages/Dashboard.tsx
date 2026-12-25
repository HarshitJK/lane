import { useState, useRef } from "react";
import { Search } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Counter from "../components/reactbits/Counter";
import Spotlight from "../components/reactbits/SpotlightCard";
import Stepper, { Step } from "../components/reactbits/Stepper";
import AnimatedList from "../components/reactbits/AnimatedList";
import { useMutation } from "@tanstack/react-query";
import { type Staff, type Action } from "../types";
import { api, client } from "../services/api";
import { time } from "../components/Common";
type Task = {
  kind: Action["kind"];
  id: string;
  sequence: number;
  items?: number;
};
const labels = {
  open: "Open counter",
  close: "Close counter",
  start: "Start billing",
  complete: "Complete billing",
  depart: "Mark departure",
  correct: "Correct quantity",
  reassign: "Reassign",
};
export default function Dashboard({ data }: { data: Staff }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(1),
    [target, setTarget] = useState("");
  const { counters, visits, served, sequence } = data;
  const [query, setQuery] = useState(""),
    [task, setTask] = useState<Task>(),
    dialog = useRef<HTMLDialogElement>(null);
  const change = useMutation({
    mutationFn: (a: Action) => api.act(a, task!.sequence),
    onSuccess: () => dialog.current?.close(),
    onSettled: () => client.invalidateQueries({ queryKey: ["staff"] }),
  });
  function button(kind: Task["kind"], id: string, items?: number | null) {
    return (
      <button
        className={["start", "complete", "open"].includes(kind) ? "accent" : ""}
        onClick={() => {
          change.reset();
          setStep(1);
          setTarget("");
          setTask({ kind, id, sequence, items: items ?? undefined });
          dialog.current?.showModal();
        }}
      >
        {labels[kind]}
      </button>
    );
  }
  const waiting = visits.filter((v) => v.status === "Waiting");
  const available = counters.filter(
    (c) => c.status === "Available" || c.status === "Occupied",
  );
  const summary = [
    ["Total counters", counters.length],
    ...(["Available", "Occupied", "Closed", "Out of service"] as const).map(
      (s) => [s, counters.filter((c) => c.status === s).length] as const,
    ),
    ["Waiting", waiting.length],
    ["Served", served],
  ] as const;
  const feed = visits.filter(
    (v) => v.counter && ["Waiting", "Billing"].includes(v.status),
  );
  const rows = visits.filter((v) =>
    [v.id, v.counter, v.status]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <h1>Checkout floor</h1>
      <div className="stats panel">
        {summary.map(([name, value]) => (
          <div key={name}>
            <p>{name}</p>
            <strong data-state={name}>
              {reduced ? (
                value
              ) : (
                <Counter
                  value={value}
                  intro={false}
                  duration={0.32}
                  motionBlur={false}
                  bounce={0}
                  fade={0}
                  padding={0}
                  textColor="currentColor"
                  fontSize={26}
                  fontWeight={700}
                />
              )}
            </strong>
          </div>
        ))}
      </div>
      <div
        className="lanes panel"
        tabIndex={0}
        role="region"
        aria-label="Checkout lanes"
      >
        {!counters.length && "No counters configured."}
        {counters.map((c) => {
          const line = waiting.filter((v) => v.counter === c.id),
            active = visits.find(
              (v) => v.counter === c.id && v.status === "Billing",
            ),
            open = available.includes(c);
          return (
            <article key={c.id} data-state={c.status}>
              <Spotlight
                className="lane"
                intensity={reduced ? 0 : 0.035}
                flare={false}
                proximity={0}
                smoothing={0}
              >
                <div className="sign">
                  <h3 aria-label={"Counter " + c.id}>{c.id}</h3>
                  <span>{c.status}</span>
                </div>
                <dl>
                  {[
                    [
                      "Physical",
                      c.occupied == null
                        ? "Unknown"
                        : c.occupied
                          ? "Occupied"
                          : "Clear",
                    ],
                    ["Billing", active?.id ?? "Idle"],
                    ["Remaining", time(c.remaining)],
                    ["Queued work", time(c.workload)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {c.startedAt && (
                  <p>Started {new Date(c.startedAt).toLocaleTimeString()}</p>
                )}
                <div className="queue">
                  <p>Waiting · {line.length}</p>
                  <ol>
                    {line.map((v) => (
                      <li key={v.id}>{v.id}</li>
                    ))}
                  </ol>
                  {!line.length && <span>—</span>}
                </div>
                <div className="actions">
                  {active
                    ? button("complete", active.id)
                    : open && line.length > 0 && button("start", line[0].id)}
                  {active ? null : open ? (
                    button("close", c.id)
                  ) : c.status === "Closed" ? (
                    button("open", c.id)
                  ) : (
                    <p>Service required</p>
                  )}
                </div>
              </Spotlight>
            </article>
          );
        })}
      </div>
      <div className="lower">
        <section className="feed">
          <h2>Live assignments</h2>
          <div className="panel">
            {feed.length ? (
              <AnimatedList
                items={feed.map((v) => ({
                  id: v.id,
                  title: v.id,
                  meta: v.counter,
                }))}
                renderItem={(_, i) => (
                  <span className="assignment">
                    <b>{feed[i].id}</b>
                    <span>{feed[i].status}</span>
                    <strong>{feed[i].counter}</strong>
                  </span>
                )}
                onItemSelect={(_, i) => setQuery(feed[i].id)}
                showGradients={false}
                loop={false}
                frame={false}
                radius={4}
                gap={0}
                maxHeight={310}
                width="100%"
                animation={reduced ? "none" : "fade"}
                animateOnce
                accentColor="var(--blue)"
                selectOnHover={false}
              />
            ) : (
              <p className="p-4">No active assignments</p>
            )}
          </div>
        </section>
        <section className="records">
          <div className="row section">
            <h2>Customers</h2>
            <label className="search">
              <Search />
              <input
                type="search"
                aria-label="Search visits"
                placeholder="Search visits or counters"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="panel overflow-auto" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    "Visit ID",
                    "Items",
                    "Confidence",
                    "Predicted",
                    "Counter",
                    "Status",
                    "Actions",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <b>{v.id}</b>
                    </td>
                    <td>{v.items ?? "—"}</td>
                    <td className={(v.confidence ?? 1) < 0.7 ? "warn" : ""}>
                      {v.confidence == null
                        ? "—"
                        : Math.round(v.confidence * 100) + "%"}
                    </td>
                    <td>{time(v.duration)}</td>
                    <td>{v.counter ?? "—"}</td>
                    <td>{v.status}</td>
                    <td>
                      {["Waiting", "Billing"].includes(v.status) && (
                        <div className="flex gap-1">
                          {button("correct", v.id, v.items)}
                          {button("depart", v.id)}
                          {v.status === "Waiting" &&
                            !available.some((c) => c.id === v.counter) &&
                            available.length > 0 &&
                            button("reassign", v.id)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className="p-5">No matching visits.</p>}
          </div>
        </section>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="operation"
        onCancel={(e) => {
          if (change.isPending) e.preventDefault();
        }}
      >
        {task && (
          <form
            key={task.kind + task.id}
            onSubmit={(e) => {
              e.preventDefault();
              if (task.kind === "reassign" && step === 1) {
                if (target) setStep(2);
                return;
              }
              const f = new FormData(e.currentTarget),
                { kind, id } = task;
              change.mutate(
                kind === "correct"
                  ? { kind, id, items: Number(f.get("items")) }
                  : kind === "reassign"
                    ? { kind, id, counter: target }
                    : { kind, id },
              );
            }}
          >
            <h2 id="operation">
              {labels[task.kind]} · {task.id}
            </h2>
            {task.kind === "correct" ? (
              <label>
                Actual items
                <input
                  type="number"
                  name="items"
                  min="0"
                  required
                  defaultValue={task.items}
                />
              </label>
            ) : task.kind === "reassign" ? (
              <Stepper
                step={step}
                frame={false}
                showFooter={false}
                disableStepIndicators
                transition="none"
                width="100%"
                accentColor="var(--blue)"
                indicator="bars"
              >
                <Step>
                  <label>
                    Choose an open counter
                    <select
                      required
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    >
                      <option value="">Select counter</option>
                      {available.map((c) => (
                        <option key={c.id}>{c.id}</option>
                      ))}
                    </select>
                  </label>
                </Step>
                <Step>
                  <p>
                    Direct {task.id} to counter {target}. Confirm the customer
                    knows the new location.
                  </p>
                </Step>
              </Stepper>
            ) : (
              <p>
                {task.kind === "close"
                  ? "Check active bills and notify waiting customers before closing."
                  : "Confirm this change to the live queue."}
              </p>
            )}
            {task.sequence !== sequence && (
              <p role="alert">
                Queue changed. Cancel and review the latest data.
              </p>
            )}
            {change.error && <p role="alert">{change.error.message}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={change.isPending}
                onClick={() => dialog.current?.close()}
              >
                Cancel
              </button>
              <button
                disabled={
                  (task.kind === "reassign" && !target) ||
                  change.isPending ||
                  task.sequence !== sequence
                }
                className="primary"
              >
                {task.kind === "reassign" && step === 1
                  ? "Continue"
                  : "Confirm"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
