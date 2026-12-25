# Backend 2 handoff

These are proposed wire contracts. No application backend was present for verification. Confirm them with Backend 2 before deployment. Backend 1 delivers detection, product estimates and occupancy to Backend 2. Only Backend 2 resolves temporary tracking IDs to permanent visit IDs, owns queue ordering, estimates time, allocates counters and authorises mutations. The browser never consumes camera events directly.

## Transport and session

All REST paths below are relative to /api/v1. Use JSON, seconds for durations, UTC timestamps and consistent string counter IDs such as "02". Successful writes may return 204. Reject invalid input, unauthorised operations, stale snapshots and illegal transitions on the server. The UI does not retry mutations automatically. Use 409 for conflicts and 403 for permission denials.

POST /auth/login accepts {username,password} and returns {name}. GET /auth/session returns {name} or 401. POST /auth/logout accepts {} and revokes the session. Use a server-managed Secure HttpOnly SameSite cookie, validate request origins and enforce CSRF protection and staff authorisation at the server including WebSocket upgrades. For separate origins configure an explicit credentialed CORS allowlist. No remember-session contract is assumed. Staff HTTP 401 or socket close code 4401 ends access. Never log credentials. Public endpoints must ignore cookies and never return private fields, even for a signed-in browser.

## Public handoff

GET /display returns only the strict schema in src/types.ts. Example

```json
{"sequence":42,"state":"assigned","counter":"02","clearedThrough":41}
```

States are ready, detecting, processing, waiting, assigned, camera and unavailable. Only send direction ("left" or "right") with a configured physical orientation. The counter number is one to four digits. No token, tracking ID, visit, workload or staff data belongs here.

Persist monotonically increasing snapshot sequences across restarts. Keep the current assignment on the server until entry clearance or confirmed handoff. Set clearedThrough to the last released sequence, including on later snapshots so reconnects recover missed clearances. For example, release 42 with {"sequence":43,"state":"ready","clearedThrough":42}. Never change an announced assignment on a faster estimate. Exceptional reassignment requires staff coordination and explicit handoff.

## Staff

GET /counters returns {sequence, counters, visits, served, camera}. Include all active visits in backend queue order, plus any recent history for the table. Define served for the agreed reporting period. Camera is boolean or null. Availability counts use status, never inferred physical occupancy. See src/types.ts for exact schemas and enum casing.

- GET /counters/{id} returns one counter with id, status, occupied, remaining, workload and optional startedAt. Unknown physical occupancy and estimates use null.
- GET /assignments/{customer_id} returns one visit with id, counter, items, confidence (0–1), duration and status. customer_id always means the permanent visit ID.
- POST /billing/{customer_id}/start and /complete accept {sequence}. Confirm the queue head and billing eligibility atomically.
- PATCH /counters/{id}/status accepts {sequence,status} with Available or Closed. Resolve active bills first. Leave affected waiting visits visible for explicit reassignment.
- PATCH /customers/{customer_id}/quantity accepts {sequence,items}.
- POST /events/departures accepts {sequence,customer_id}.
- POST /assignments/{customer_id}/reassign accepts {sequence,counter}. Validate the target and record the exception.

The last three routes and authentication need team agreement. After a successful commit publish an invalidation on /ws/staff and, only for a public change, /ws/display. Each socket carries only {"sequence":43} in its own sequence space. Do not send staff snapshots via the public channel. The frontend refetches on notices and reconnect, ignores repeated notices and rejects old snapshots. Fallback refresh runs every 15 seconds when live and every 3 seconds during recovery. Reconnect delays grow from 0.5 to 30 seconds.

## Analytics

GET /analytics returns the schema in src/pages/Analytics.tsx. Return the full supported dates and counters arrays with every response. Empty arrays hide filters. Accept optional date and counter query parameters only where supported. Return simulated, average, p95, checkout, utilisation, billingAccuracy, productAccuracy, optimised and shortest. Use 0–100 percentages and seconds for mean waiting times under both policies. Return served and work as arrays of {label,value} for time buckets and counter workload minutes respectively. Return null for missing measurements and [] for absent series. Agree accuracy definitions, store timezone and matched comparison cohorts before reporting results. The local report fixture is illustrative and leaves unmeasured accuracy and allocation comparisons empty.