import { useState } from "react";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Brand, Theme } from "../components/Common";
import FadeContent from "../components/reactbits/FadeContent";
import DotGrid from "../components/reactbits/DotGrid";
import { useReducedMotion } from "motion/react";
import { api, client, mock } from "../services/api";
export default function Login() {
  const reduced = useReducedMotion();
  const [show, set] = useState(false),
    go = useNavigate();
  const login = useMutation({
    mutationFn: api.login,
    onSuccess: (user) => {
      client.setQueryData(["session"], user);
      go("/staff", { replace: true });
    },
  });
  return (
    <main className="login">
      <section className="identity">
        <DotGrid
          className="grid-art"
          dotSize={2.5}
          gap={18}
          baseColor="#ffffff"
          activeColor="#ffffff"
          opacity={0.23}
          intro={false}
          mouseInteraction={!reduced}
          clickShock={false}
          glow={0}
          fade={0}
        />
        <Brand />
        <h2>Intelligent Queue &amp; Counter Optimisation System</h2>
      </section>
      <section className="signin">
        <Theme />
        <FadeContent
          trigger="mount"
          className="entry"
          duration={reduced ? 0 : 0.32}
          once
        >
          <h1>Staff sign in</h1>
          <p>
            {mock
              ? "Simulation only. Use any test values."
              : "Sign in to manage checkout operations."}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              login.mutate({
                username: String(f.get("username")).trim(),
                password: String(f.get("password")),
              });
            }}
          >
            <label>
              Email or username
              <input
                name="username"
                required
                pattern=".*\S.*"
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <div className="relative">
                <input
                  name="password"
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => set(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {login.error && <p role="alert">{login.error.message}</p>}
            <button className="primary" disabled={login.isPending}>
              {login.isPending ? "Signing in…" : "Sign in"}
              <ArrowRight />
            </button>
          </form>
        </FadeContent>
      </section>
    </main>
  );
}
