# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Implement React route components with loading, success, empty, and error states. Route API requests through `octofit-tracker/frontend/src/api/client.ts`, which owns URL construction and fetch behavior, and keep rendering concerns inside reusable presentation components.
- Logic tier decision: Keep Express route handlers thin. Add explicit service functions for validation and data operations, and return a deliberate 4xx response for invalid IDs or missing referenced records instead of allowing Mongoose cast errors or internal errors to escape.
- Data tier decision: Put schema-required fields and defaulted arrays in Mongoose models. Use MongoDB's shared connection configuration and stable, idempotent seed upserts; preserve unrelated records and reconcile an existing demo user's team membership.
- Activity tracking approach: Define required `user`, `team`, `type`, `minutes`, `points`, and `occurredAt` fields in the model. For POST requests, validate ObjectIds and verify the referenced user and team exist, then compute positive points and an occurrence timestamp in the service before creating the record.
- Team management approach: Require team `name` and `mascot`, default `members` to an empty array, and expose team creation/listing through `/api/teams`. Validate that the submitted name is present and retain submitted members by their user IDs.
- Leaderboard approach: Aggregate activities by team, sum `points`, order teams highest total first, and assign 1-based ranks in the service. Return only `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the seeded user by email, use their fitness goal plus recent activity types to choose matching workouts, and return the first suggestion with a reason tied to the user's goal or recent activity. Return a 4xx status for an unknown email.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies required Mongoose fields, team defaults and members, workout fields, and representative seed data.
  - Current result: seed coverage passes; user, team, activity, and workout validation cases fail because required schema fields are not implemented.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity validation and creation, team management, leaderboard ranking, and user-specific workout suggestions.
  - Current result: all four API contract cases fail. `501` responses indicate missing route behavior, the leaderboard is empty, and workout suggestions do not match the seeded user's goal/activity.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies route rendering, API calls, and accessible loading, empty, success, and error states.
  - Current result: all 15 presentation contract cases fail because the starter pages do not implement the expected data and state behavior.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verifies backend TypeScript correctness without emitting output.
  - Current result: passes.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Runs the frontend TypeScript check and Vite production build.
  - Current result: passes.
- Smallest verification loop: run the data suite, then the API suite, then the frontend suite, and finish with both build commands. A tier should only be marked complete after its targeted suite passes; builds confirm integration and type safety but do not replace contract tests.
