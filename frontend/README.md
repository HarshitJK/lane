# Lane · Checkout operations

React, TypeScript, Vite, Tailwind, React Router, TanStack Query and Lucide. Analytics loads Recharts on demand. Local Public Sans and Barlow Condensed fonts keep checkout screens independent of a font CDN. Zod validates network responses.

## Run locally

Use Node 24 and npm. From this directory in PowerShell run

```powershell
npm ci
$env:VITE_MOCK='true'
npm run dev
```

Open the Vite URL with /login for staff or /display on a separate kiosk. /staff and /staff/analytics require a session. In simulation enter any nonempty test values. Never use real credentials in simulation. The development banner selects a scenario or a public display state. Select another scenario after Interruption to restore service. Refresh resets fixtures. The simulated session flag lasts for this tab. Fixtures are independent per tab and do not allocate customers or recompute predictions. Some mutations clear estimates until a scenario is reloaded. The later-start fixture shows billing start timestamps and remaining times on counters 01 and 02.

For integration remove the shell override with `Remove-Item Env:VITE_MOCK`, copy .env.example to .env.local and set VITE_BACKEND_URL to the backend origin if different from the frontend. Restart Vite after changing configuration. Same-origin is the default. Production builds exclude simulation. API errors never activate it.

## Verify

```powershell
npm run lint
npm test
npm run build
npm run e2e
```

The build runs TypeScript first. The browser suite requires installed Chrome, ports 5181 and 4181 and an up-to-date build. It uses local simulation and intercepted HTTP/WebSocket traffic. It does not validate a deployed backend, real camera, hardware kiosk or store performance.

Serve dist over HTTPS, rewrite SPA routes to index.html and proxy /api/v1 and WebSocket upgrades under /ws to Backend 2. Keep staff and public screens in separate browser profiles. Use browser kiosk mode for full-screen signage. See [integration contract](INTEGRATION.md).

## Component credits

The [React Bits](https://reactbits.dev/) TS + Tailwind components by David Haz are stored in src/components/reactbits/ under [MIT plus Commons Clause terms](src/components/reactbits/LICENSE.md). The display uses Animated Content, Blur Text and a flat colour adaptation of Shiny Text. Login uses Dot Grid and Fade Content. Staff uses Line Sidebar, Counter, Spotlight Card with a flat tint, Animated List and Stepper. Analytics uses Count Up and Animated Content. Motion and GSAP support these components. Sample assets were removed and Stepper uses Lucide. Retain the license with the application. Do not redistribute the component separately. Font and component notices ship in public/.