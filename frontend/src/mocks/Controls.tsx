import { reset, scenario, scenarios, show, states } from "./server";
export default function Controls() {
  const display = location.pathname === "/display";
  return (
    <div className="demo">
      Simulation · Development{" "}
      {display ? (
        <select
          aria-label="Display state"
          onChange={(e) => show(states[e.target.selectedIndex])}
        >
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ) : (
        <select
          defaultValue={scenarios[scenario]}
          aria-label="Scenario"
          onChange={(e) => reset(e.target.selectedIndex)}
        >
          {scenarios.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      )}
    </div>
  );
}
