import { ScanBarcode, Sun, Moon } from "lucide-react";
import { useState } from "react";
export function Brand() {
  return (
    <strong className="brand">
      <ScanBarcode />
      Lane
    </strong>
  );
}
export function Theme() {
  const [dark, set] = useState(
    document.documentElement.classList.contains("dark"),
  );
  return (
    <button
      aria-label="Toggle dark mode"
      aria-pressed={dark}
      onClick={() => {
        set(!dark);
        document.documentElement.classList.toggle("dark", !dark);
        localStorage.theme = dark ? "light" : "dark";
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
export function time(s: number | null) {
  return s == null
    ? "—"
    : Math.floor(s / 60) +
        "m " +
        String(Math.floor(s % 60)).padStart(2, "0") +
        "s";
}
