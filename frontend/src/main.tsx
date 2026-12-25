import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { client, mock } from "./services/api";
const CustomerDisplay = lazy(() => import("./pages/CustomerDisplay"));
const Login = lazy(() => import("./pages/Login"));
const Staff = lazy(() => import("./pages/Staff"));
import "@fontsource-variable/public-sans";
import "@fontsource/barlow-condensed/700.css";
import "./styles.css";
const Controls = import.meta.env.DEV
  ? lazy(() => import("./mocks/Controls"))
  : null;
document.documentElement.classList.toggle(
  "dark",
  localStorage.theme
    ? localStorage.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches,
);
function App() {
  const { pathname } = useLocation();
  return (
    <>
      {mock && Controls && (
        <Suspense>
          <Controls key={pathname} />
        </Suspense>
      )}
      <Suspense fallback={<p className="p-6">Loading...</p>}>
        <Routes>
          <Route path="/display" element={<CustomerDisplay />} />
          <Route path="/login" element={<Login />} />
          <Route path="/staff/*" element={<Staff />} />
          <Route path="*" element={<Navigate to="/staff" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
