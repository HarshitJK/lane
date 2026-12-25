import { ArrowLeft, ArrowRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import AnimatedContent from "../components/reactbits/AnimatedContent";
import BlurText from "../components/reactbits/BlurText";
import ShinyText from "../components/reactbits/ShinyText";
import { Brand, Theme } from "../components/Common";
import { useLive } from "../services/live";
import { display } from "../types";
const copy = {
  ready: "Please step forward",
  detecting: "Detecting customer",
  processing: "Finding your counter…",
  waiting: "Please wait for a counter",
  camera: "Camera unavailable",
  unavailable: "Please ask staff for help",
  offline: "System disconnected",
  connecting: "Connecting…",
  assigned: "Proceed to Counter",
};
export default function CustomerDisplay() {
  const reduced = useReducedMotion();
  const { data: d, status } = useLive("display", display);
  const state =
    d?.state === "assigned"
      ? "assigned"
      : status === "Offline"
        ? "offline"
        : (d?.state ?? "connecting");
  return (
    <main className={"screen " + state}>
      <header>
        <Brand />
        <Theme />
      </header>
      <section role="status" aria-live="polite">
        {state === "assigned" ? (
          <AnimatedContent
            trigger="mount"
            key={d?.counter}
            distance={reduced ? 0 : 8}
            initialOpacity={reduced ? 1 : 0.75}
            duration={reduced ? 0 : 0.22}
            once
          >
            <h1>{copy.assigned}</h1>
            <strong
              style={{
                fontSize:
                  "min(" +
                  Math.floor(
                    94 /
                      ((d?.counter?.length ?? 2) * 0.49 +
                        (d?.direction ? 0.6 : 0)),
                  ) +
                  "vw,82dvh)",
              }}
            >
              {d?.direction === "left" && <ArrowLeft />}
              {d?.counter}
              {d?.direction === "right" && <ArrowRight />}
            </strong>
          </AnimatedContent>
        ) : (
          <h1>
            {reduced ? (
              copy[state]
            ) : state === "ready" ? (
              <BlurText
                trigger="load"
                text={copy.ready}
                delay={45}
                stepDuration={0.12}
                distance={4}
                blur={3}
              />
            ) : state === "detecting" ? (
              <ShinyText
                trigger="view"
                shineWidth={22}
                speed={1.2}
                text={copy.detecting}
              />
            ) : (
              copy[state]
            )}
          </h1>
        )}
        {["offline", "camera"].includes(state) && (
          <p>Please ask staff for help</p>
        )}
      </section>
      <footer>
        <span className={status === "Offline" ? "bad" : ""}>
          {status === "Live" && state === "ready" ? "System ready" : status}
        </span>
      </footer>
    </main>
  );
}
