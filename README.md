# KeepOrLapse

A small web app that makes a team decide which software subscriptions to keep before they renew.

**The problem:** small teams pay for many tools that renew automatically. Nobody is clearly responsible for each one, so tools that are no longer used keep getting charged. KeepOrLapse gives every subscription an owner, who must mark it Keep or Cancel before the renewal date.

![Dashboard with spend, decisions, renewals and savings](docs/screenshots/dashboard.png)

## Features

- Open a dashboard that shows:
  - average monthly spend, and the charges expected in each of the next 12 months, with and without planned cancellations
  - how many subscriptions are undecided, marked keep and marked cancel
  - how many are past due, renew within 7 days or renew in 8 to 30 days
  - the next ones that need a decision
  - the yearly cost saved by ended subscriptions, over the last 6 months
- Switch the two money charts to a table of the same numbers.
- Add a subscription with its owner, cost, billing cycle and next renewal date.
- See which subscriptions renew within 30 days and still need a decision.
- Mark each one **Keep** or **Cancel**, with a reason, and change your mind later.
- Record a renewal. The date moves forward one period and the app asks for a new decision.
- Confirm a cancellation. The subscription moves to Ended and stays as a read-only record.
- Follow the history of decisions and renewals, including renewals that happened without a decision.
- Search by tool or owner, and open a list for each decision from the sidebar. The search and list are kept in the URL, so they can be refreshed or shared.
- Use it on any screen size. The dashboard fills wide screens and becomes a single column on phones.
- Get clear messages for invalid input, missing records, actions that are not allowed and a server that is down.

### Workflow

```mermaid
stateDiagram-v2
  [*] --> Undecided: Add
  Undecided --> Keep
  Undecided --> Cancel
  Keep --> Cancel: Change decision
  Cancel --> Keep: Change decision
  Keep --> Undecided: Record renewal
  Undecided --> Undecided: Record renewal
  Cancel --> Ended: Confirm cancellation
  Ended --> [*]
```

## Technologies

| Part | Used |
| --- | --- |
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express 5 |
| Frontend | React 19, React Router, Vite, plain CSS |
| Charts, icons and font | Recharts, Lucide, Poppins |
| Testing | Vitest, Supertest |

## Architecture

```mermaid
flowchart LR
  A[React pages] --> B[api/subscriptions.js]
  B -->|HTTP and JSON| C[Express routes]
  C --> D[Controllers]
  D --> E[Service: business rules]
  E --> F[Mongoose model]
  F --> G[(MongoDB)]
```

```text
server/
  src/
    config/        database connection and shared constants
    models/        Subscription schema and field validation
    services/      business rules and database queries
    controllers/   read the request, call the service, send the response
    routes/        URL to controller mapping
    middleware/    id check, body check, error handling
    utils/         date calculations and the AppError class
    app.js         builds the Express app
    server.js      connects to MongoDB and starts the app
  tests/           API and date tests
client/
  src/
    api/           every call to the backend
    pages/         one component per screen
    components/    the sidebar, dashboard cards, forms and other pieces
    utils/         formatting, chart colours and the list of views
```

### Design decisions

- **Renewal dates are stored as `YYYY-MM-DD` text.** They mean a calendar day, not a moment in time. Storing text avoids time zone shifts, and this format still sorts correctly.
- **Deciding, renewing and ending have their own endpoints.** Each has rules that a normal edit does not, and each adds a history entry in the same save.
- **The history is embedded in the subscription document.** It is always read together with its subscription, so a separate collection would only add a second query.
- **The dashboard has one endpoint.** The server loads the subscriptions once and calculates every number, so the frontend only draws them. This is simple and fast enough for the tens of subscriptions a small team has.
- **Simultaneous changes are detected.** With Mongoose's `optimisticConcurrency`, a save fails with a 409 if someone else changed the subscription after the request read it.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check that the API is running |
| GET | `/api/dashboard` | All the numbers on the dashboard |
| GET | `/api/subscriptions` | List subscriptions. Optional: `search`, and `view` as `active`, `needs-decision`, `keep`, `cancel` or `ended` |
| GET | `/api/subscriptions/:id` | Get one subscription with its history |
| POST | `/api/subscriptions` | Add a subscription |
| PATCH | `/api/subscriptions/:id` | Edit its details |
| PATCH | `/api/subscriptions/:id/decision` | Set the decision to `keep` or `cancel`, with an optional `reason` |
| POST | `/api/subscriptions/:id/renew` | Record a renewal, on or after the renewal date |
| POST | `/api/subscriptions/:id/end` | Confirm a cancellation |
| DELETE | `/api/subscriptions/:id` | Delete the record |

Errors always have the same shape. `fields` is only present for validation errors:

```json
{ "error": { "message": "Please fix the highlighted fields", "fields": { "name": "Tool name is required" } } }
```

## Setup

You need [Node.js](https://nodejs.org) 22.12 or newer, and MongoDB. For MongoDB, use a local install, [Docker](https://www.docker.com) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. Install the dependencies from the project root:

   ```bash
   npm run install:all
   ```

2. Create the server's settings file:

   ```bash
   cp server/.env.example server/.env
   ```

   On the Windows Command Prompt, use `copy server\.env.example server\.env`. If you use Atlas, set `MONGODB_URI` in this file to your connection string.

   `TIME_ZONE` decides when a new day starts. The default is `Asia/Kolkata`.

3. Start MongoDB. With Docker:

   ```bash
   docker compose up -d
   ```

## Running the app

```bash
npm run seed   # optional: adds eight sample subscriptions to an empty database
npm run dev    # starts the API and the React app together
```

Open <http://localhost:5173>. The API runs on port 5050.

## Testing

```bash
npm test
```

The API tests need MongoDB to be running. They use a separate database, `keeporlapse-test`, and clear it as they run. To use a different one, set `MONGODB_TEST_URI`.

They cover adding, validating, listing, searching, editing and deleting subscriptions, the 30-day decision window, the rules for deciding, renewing and ending, simultaneous changes, and the dashboard's totals, charges by month and savings. Separate tests cover date calculations, such as renewing on 31 January, and frontend formatting.

## Screenshots

| Subscriptions | Subscription page | Validation |
| --- | --- | --- |
| ![List of subscriptions with renewal dates and decisions](docs/screenshots/list.png) | ![Subscription page with decision and history](docs/screenshots/detail.png) | ![Form showing validation errors](docs/screenshots/validation.png) |

## Known limitations

- There are no user accounts, so anyone who can open the app can change anything. The owner is only a name.
- The app does not send reminders. Someone has to open it to see what needs a decision.
- It does not connect to vendors. Renewals and cancellations are recorded by hand.
- The upcoming charges assume that costs and billing cycles stay the same.
- All costs are in Indian rupees.
- A monthly renewal on the 31st moves to the last day of a shorter month and then stays on that day. Edit the date to move it back.
- If two people have the edit form open, the later save wins.
- The React components have no automated tests.

## AI development experience

<!--
  TODO: complete this section before you submit, then delete this comment.
  Write only what really happened. Keep 3 to 5 activities.
  Also mention any other AI tools that helped build the project.
-->

> **TODO:** describe in 2 or 3 sentences how you used the Code0 VS Code extension and any other AI tools.

### Activity 1: TODO title

- **What I asked Code0 to do:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Final outcome:** TODO (link the commit)

### Activity 2: TODO title

- **What I asked Code0 to do:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Final outcome:** TODO (link the commit)

### Activity 3: TODO title

- **What I asked Code0 to do:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Final outcome:** TODO (link the commit)
