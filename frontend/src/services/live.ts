import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { client, request, origin, mock } from "./api";
import { reconcile, version } from "../types";
const event = z.strictObject(version);
export function useLive<T extends { sequence: number }>(
  channel: "staff" | "display",
  schema: z.ZodType<T>,
) {
  const [socket, set] = useState(mock ? "Simulation" : "Connecting");
  const q = useQuery({
    queryKey: [channel],
    queryFn: async () =>
      schema.parse(
        await request(channel === "staff" ? "/counters" : "/display"),
      ),
    structuralSharing: (prev, next) =>
      reconcile(prev as T | undefined, next as T),
    refetchInterval: socket === "Live" ? 15000 : 3000,
  });
  useEffect(() => {
    let stopped = false,
      timer: number,
      ws: WebSocket | undefined,
      attempt = 0,
      seen = -1;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: [channel] });
    };
    if (mock) {
      window.addEventListener("snapshot", refresh);
      return () => window.removeEventListener("snapshot", refresh);
    }
    function connect() {
      if (stopped) return;
      const url = new URL("/ws/" + channel, origin);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      const s = (ws = new WebSocket(url));
      s.onopen = () => {
        if (stopped) return;
        set("Live");
        refresh();
        timer = window.setTimeout(() => {
          attempt = 0;
        }, 10000);
      };
      s.onmessage = (e) => {
        try {
          const { sequence } = event.parse(JSON.parse(e.data));
          if (sequence > seen) {
            seen = sequence;
            refresh();
          }
        } catch {
          /* Ignore unrecognised notices */
        }
      };
      s.onclose = (e) => {
        if (stopped) return;
        clearTimeout(timer);
        if (channel === "staff" && e.code === 4401) {
          client.clear();
          location.replace("/login");
          return;
        }
        set("Reconnecting");
        timer = window.setTimeout(
          connect,
          Math.min(30000, 500 * 2 ** attempt++),
        );
      };
    }
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      ws?.close();
    };
  }, [channel]);
  return { ...q, status: q.error ? "Offline" : socket };
}
