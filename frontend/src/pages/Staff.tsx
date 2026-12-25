import { lazy, Suspense, useState } from "react";
import { useNavigate, Navigate, useLocation } from "react-router-dom";
import { PanelLeft, LogOut, Radio, Camera, Server } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Brand, Theme } from "../components/Common";
import { api, client } from "../services/api";
import { useLive } from "../services/live";
import { staff } from "../types";
import LineSidebar from "../components/reactbits/LineSidebar";
import { useReducedMotion } from "motion/react";
import Dashboard from "./Dashboard";
const Analytics = lazy(() => import("./Analytics"));
export default function Staff() {
  const auth = useQuery({
    queryKey: ["session"],
    queryFn: api.session,
    refetchInterval: 60000,
  });
  if (auth.isPending) return <p className="p-8">Checking session…</p>;
  if (auth.isError)
    return (
      <p className="p-8">
        Session unavailable.{" "}
        <button onClick={() => auth.refetch()}>Retry</button>
      </p>
    );
  return auth.data ? (
    <Shell name={auth.data.name} />
  ) : (
    <Navigate to="/login" replace />
  );
}
function Shell({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const [fold, set] = useState(false);
  const { data, status, error, isPending } = useLive("staff", staff);
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      client.clear();
      location.replace("/login");
    },
  });
  const analytics = useLocation().pathname === "/staff/analytics";
  return (
    <div className={"shell " + (fold ? "fold" : "")}>
      <aside>
        <Brand />
        <LineSidebar
          key={String(analytics)}
          items={["Overview", "Analytics"]}
          defaultActive={analytics ? 1 : 0}
          onItemClick={(i) => navigate(i ? "/staff/analytics" : "/staff")}
          showIndex={false}
          maxShift={reduced ? 0 : 2}
          smoothing={reduced ? 0 : 100}
          scaleTick={!reduced}
          markerLength={22}
          markerGap={10}
          fontSize={1}
          accentColor="var(--blue)"
          markerColor="var(--border)"
          textColor="var(--ink)"
        />
        <div className="systems">
          <p>
            <Server />
            Backend <b>{error ? "Offline" : data ? "Online" : "…"}</b>
          </p>
          <p>
            <Camera />
            Camera{" "}
            <b>
              {data?.camera == null
                ? "Unknown"
                : data.camera
                  ? "Online"
                  : "Offline"}
            </b>
          </p>
        </div>
      </aside>
      <main>
        <header>
          <button aria-label="Toggle navigation" onClick={() => set(!fold)}>
            <PanelLeft />
          </button>
          <span
            className={
              "link " +
              (status === "Live" || status === "Simulation" ? "" : "bad")
            }
          >
            <Radio />
            {status}
          </span>
          <Theme />
          <details>
            <summary>
              <b>{name[0]}</b>
              <span>{name}</span>
            </summary>
            <div className="panel">
              <p>{name}</p>
              <button
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                <LogOut />
                Sign out
              </button>
              {logout.error && <p role="alert">Sign out failed. Retry.</p>}
            </div>
          </details>
        </header>
        <div className="content">
          {error && <p role="alert">Operations unavailable. Retrying…</p>}
          {analytics ? (
            <Suspense fallback="Loading analytics…">
              <Analytics />
            </Suspense>
          ) : isPending ? (
            "Loading counters…"
          ) : data && !error ? (
            <Dashboard data={data} />
          ) : null}
        </div>
      </main>
    </div>
  );
}
