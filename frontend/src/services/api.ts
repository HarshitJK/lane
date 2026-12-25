import { QueryClient } from "@tanstack/react-query";
import { counter, visit, session, type Action } from "../types";
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, networkMode: "always" },
    mutations: { retry: false, networkMode: "always", gcTime: 0 },
  },
});
export const mock = import.meta.env.DEV && import.meta.env.VITE_MOCK === "true";
export const origin = import.meta.env.VITE_BACKEND_URL || location.origin;
export async function request(path: string, method = "GET", body?: unknown) {
  if (import.meta.env.DEV && mock)
    return (await import("../mocks/server")).handle(path, body);
  const pub = path === "/display";
  let response: Response;
  try {
    response = await fetch(new URL("/api/v1" + path, origin), {
      method,
      credentials: pub ? "omit" : "include",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: body ? { "Content-Type": "application/json" } : {},
      body: JSON.stringify(body),
    });
  } catch {
    throw Error("Cannot reach the server. Please retry.");
  }
  if (response.status === 401 && !pub) {
    if (path === "/auth/login")
      throw Error("Check your username and password.");
    if (path === "/auth/session") {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
      return null;
    }
    client.clear();
    location.replace("/login");
  }
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "Queue changed. Review and retry."
        : response.status === 403
          ? "Permission denied."
          : "Request failed. Please retry.",
    );
  return response.status === 204 ? null : (response.json() as Promise<unknown>);
}
export const api = {
  session: async () => session.nullable().parse(await request("/auth/session")),
  login: async (input: { username: string; password: string }) =>
    session.parse(await request("/auth/login", "POST", input)),
  logout: () => request("/auth/logout", "POST", {}),
  counter: async (id: string) =>
    counter.parse(await request("/counters/" + encodeURIComponent(id))),
  assignment: async (id: string) =>
    visit.parse(await request("/assignments/" + encodeURIComponent(id))),
  act: (a: Action, sequence: number) => {
    const id = encodeURIComponent(a.id);
    switch (a.kind) {
      case "open":
      case "close":
        return request("/counters/" + id + "/status", "PATCH", {
          sequence,
          status: a.kind === "open" ? "Available" : "Closed",
        });
      case "correct":
        return request("/customers/" + id + "/quantity", "PATCH", {
          sequence,
          items: a.items,
        });
      case "depart":
        return request("/events/departures", "POST", {
          sequence,
          customer_id: a.id,
        });
      case "reassign":
        return request("/assignments/" + id + "/reassign", "POST", {
          sequence,
          counter: a.counter,
        });
      default:
        return request("/billing/" + id + "/" + a.kind, "POST", { sequence });
    }
  },
};
