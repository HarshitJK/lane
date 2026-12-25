export function report(path: string) {
  const counter = new URL(path, location.origin).searchParams.get("counter");
  const work = [12, 16, 8, 27]
    .map((value, i) => ({ label: "0" + (i + 1), value }))
    .filter((x) => !counter || x.label === counter);
  return {
    simulated: true,
    dates: [],
    counters: ["01", "02", "03", "04"],
    average: counter ? null : 94,
    p95: counter ? null : 208,
    checkout: counter ? null : 156,
    utilisation: counter ? null : 71,
    billingAccuracy: null,
    productAccuracy: null,
    optimised: null,
    shortest: null,
    work,
    served: counter
      ? []
      : [12, 19, 14, 25, 32, 26].map((value, i) => ({
          label: 9 + i + ":00",
          value,
        })),
  };
}
