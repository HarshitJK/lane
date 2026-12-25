import AnimatedContent from "../components/reactbits/AnimatedContent";
import CountUp from "../components/reactbits/CountUp";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
} from "recharts";
import { z } from "zod";
import { request, mock } from "../services/api";
import { time } from "../components/Common";
const metric = z.number().nonnegative().nullable();
const schema = z.object({
  simulated: z.boolean(),
  dates: z.array(z.string()),
  counters: z.array(z.string()),
  average: metric,
  p95: metric,
  checkout: metric,
  utilisation: metric,
  billingAccuracy: metric,
  productAccuracy: metric,
  served: z.array(z.object({ label: z.string(), value: z.number() })),
  work: z.array(z.object({ label: z.string(), value: z.number() })),
  optimised: metric,
  shortest: metric,
});
function Chart({
  title,
  points,
  line = false,
  lead = false,
}: {
  title: string;
  points: { label: string; value: number }[];
  line?: boolean;
  lead?: boolean;
}) {
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--border)" />
      <XAxis dataKey="label" tickLine={false} />
      <YAxis width={44} axisLine={false} tickLine={false} />
      <Tooltip contentStyle={{ background: "var(--surface)" }} />
    </>
  );
  return (
    <article className={lead ? "panel comparison" : "panel"}>
      <h3>{title}</h3>
      {!points.length ? (
        <>
          <p>No measurements available</p>
          {lead && <p>Both methods need recorded waits for the same period.</p>}
        </>
      ) : (
        <ResponsiveContainer
          width="100%"
          height={lead ? 288 : 224}
          minWidth={0}
        >
          {line ? (
            <LineChart data={points}>
              {axes}
              <Line
                isAnimationActive={false}
                strokeWidth={3}
                dataKey="value"
                name={title}
                stroke="var(--blue)"
              />
            </LineChart>
          ) : (
            <BarChart data={points}>
              {axes}
              <Bar
                isAnimationActive={false}
                dataKey="value"
                name={title}
                fill="var(--blue)"
                maxBarSize={54}
                radius={[4, 4, 0, 0]}
              >
                {lead && (
                  <LabelList
                    dataKey="value"
                    position="insideTop"
                    fill="var(--surface)"
                  />
                )}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      )}
    </article>
  );
}
const percent = (v: number | null) => (v == null ? "—" : v + "%");
export default function Analytics() {
  const reduced = useReducedMotion();
  const [filtered, setFiltered] = useState(false);
  const [date, D] = useState(""),
    [counter, C] = useState("");
  const {
    data: d,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["analytics", date, counter],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (date) p.set("date", date);
      if (counter) p.set("counter", counter);
      return schema.parse(
        await request("/analytics" + (p.size ? "?" + p : "")),
      );
    },
  });
  if (isError)
    return (
      <p>
        Analytics unavailable. <button onClick={() => refetch()}>Retry</button>
      </p>
    );
  if (!d) return <p>Loading analytics…</p>;
  return (
    <>
      <div className="row">
        <h1>Analytics</h1>
        <div className="flex gap-2">
          {!!d.dates.length && (
            <select
              aria-label="Date"
              value={date}
              onChange={(e) => {
                setFiltered(true);
                D(e.target.value);
              }}
            >
              <option value="">All dates</option>
              {d.dates.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
          {!!d.counters.length && (
            <select
              aria-label="Counter"
              value={counter}
              onChange={(e) => {
                setFiltered(true);
                C(e.target.value);
              }}
            >
              <option value="">All counters</option>
              {d.counters.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
        </div>
      </div>
      <p>
        {mock || d.simulated ? "Simulated data" : "Operational data"} · Dashes
        indicate missing measurements
      </p>
      <div className="report">
        <div className="headlines">
          {(
            [
              ["Average wait", d.average],
              ["P95 wait", d.p95],
              ["Checkout", d.checkout],
              ["Utilisation", d.utilisation],
              ["Billing accuracy", d.billingAccuracy],
              ["Item accuracy", d.productAccuracy],
            ] as const
          ).map(([label, value], i) => (
            <div key={label}>
              <p>{label}</p>
              <strong>
                {value === null ? (
                  "—"
                ) : reduced || filtered ? (
                  i < 3 ? (
                    time(value)
                  ) : (
                    percent(value)
                  )
                ) : (
                  <CountUp
                    trigger="load"
                    to={value}
                    duration={0.45}
                    suffix={i < 3 ? " s" : "%"}
                    decimals={Number.isInteger(value) ? 0 : 1}
                  />
                )}
              </strong>
            </div>
          ))}
        </div>
        <AnimatedContent
          trigger="mount"
          className="charts"
          once
          distance={filtered || reduced ? 0 : 6}
          initialOpacity={filtered || reduced ? 1 : 0.8}
          duration={filtered || reduced ? 0 : 0.28}
        >
          <Chart
            lead
            title="Workload vs shortest queue · average wait (s)"
            points={
              d.optimised == null || d.shortest == null
                ? []
                : [
                    { label: "Workload", value: d.optimised },
                    { label: "Shortest queue", value: d.shortest },
                  ]
            }
          />
          <Chart
            title="Customers served by time (people)"
            points={d.served}
            line
          />
          <Chart title="Workload by counter (min)" points={d.work} />
        </AnimatedContent>
      </div>
    </>
  );
}
