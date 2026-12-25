# KeepOrLapse

A small web app that makes a team decide which software subscriptions to keep before they renew.

**The problem:** small teams pay for many tools that renew automatically. Nobody is clearly responsible for each one, so tools that are no longer used keep getting charged. KeepOrLapse gives every subscription an owner, who must mark it Keep or Cancel before the renewal date.

**Live demo:** <https://keeporlapse.vercel.app>. It uses shared sample data that anyone can change.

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
- Export the list you are viewing as a CSV file, with the same search and filter.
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
| Hosting | Vercel, with the API as one function |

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
api/               Vercel's entry point, which loads server/src/vercel.js
server/
  src/
    config/        database connection and shared constants
    models/        Subscription schema and field validation
    services/      business rules and database queries
    controllers/   read the request, call the service, send the response
    routes/        URL to controller mapping
    middleware/    id check, body check, error handling
    utils/         date calculations, CSV conversion and the AppError class
    app.js         builds the Express app
    server.js      connects to MongoDB and starts the app
    vercel.js      runs the same app on Vercel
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
| GET | `/api/subscriptions/export` | Download the list as CSV. Takes the same `search` and `view` |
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

## Deploying to Vercel

`vercel.json` deploys the React app and the API together, on one address.

1. In MongoDB Atlas, create a database user that can read and write only a separate database, such as `keeporlapse-demo`. Under **Network Access**, allow `0.0.0.0/0`, because Vercel's addresses change.
2. In Vercel, import this repository. If another framework preset is selected, such as Services, change it to **Other**. Keep the root directory and the other build settings as they are.
3. Before you deploy, add these environment variables:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | The Atlas connection string, ending in `/keeporlapse-demo` |
   | `TIME_ZONE` | `Asia/Kolkata` |

4. Deploy, then open `/api/health` on the new address. It returns `{"status":"ok"}` when the API can reach the database.
5. The new database is empty. To add the sample subscriptions, run this on your computer with the same connection string:

   ```bash
   MONGODB_URI="your-connection-string" npm run seed
   ```

   In PowerShell, use `$env:MONGODB_URI="your-connection-string"; npm run seed`, then close that window.

The API runs in Mumbai (`bom1`). If your database is in another region, change `regions` in `vercel.json` to the nearest one. If you change a variable later, redeploy to apply it.

## Testing

```bash
npm test
```

The API tests need MongoDB to be running. They use a separate database, `keeporlapse-test`, and clear it as they run. To use a different one, set `MONGODB_TEST_URI`.

They cover adding, validating, listing, searching, editing and deleting subscriptions, the 30-day decision window, the rules for deciding, renewing and ending, simultaneous changes, the CSV export, and the dashboard's totals, charges by month and savings. Separate tests cover date calculations, such as renewing on 31 January, and frontend formatting.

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
- The CSV file is UTF-8. Excel may show letters outside English incorrectly if you open the file directly. Use **Data > From Text/CSV** to import it.
- The React components have no automated tests.

## AI development experience

I used two AI tools:

- **Code0** (VS Code extension, with GitHub Copilot as its coding agent) helped me understand the renewal code, and then plan, build and test the CSV export. The four activities are below.
- **Claude** built most of the first version and the dashboard. It also reviewed Code0's output and helped write this README.

Code0's planning service kept returning "Not authenticated", so I approved its plan in the chat instead.

### Activity 1: Understanding the renewal flow

- **What I asked Code0 to do:** Explain what happens from clicking Renew to the MongoDB save, naming each file and function and every rule that can block a renewal, without changing code.
- **How it helped:** It traced the request from `DetailPage.jsx` through the API client, route, controller and service to the save, and listed the blocking rules and their status codes.
- **Review:** Claude compared the answer with the code and found it correct.
- **What I checked myself:** I read the `renew` rules in `subscriptionService.js`. A subscription that has ended, is marked Cancel or is not due yet cannot be renewed.
- **Final outcome:** A clear map of the code before adding a feature. No code was changed.

### Activity 2: Building the CSV export

- **What I asked Code0 to do:** Add `GET /api/subscriptions/export` and an Export CSV link that keep the current view and search.
- **How it helped:** It planned the change, then wrote `csv.js`, the controller, the route and the link in small edits that I approved one at a time. It reused the existing list query, so the export and the list always match.
- **Review:** Claude checked the diffs, and later moved the link beside the page title because it was stretched across the page.
- **What I checked myself:** I read each diff before approving it, and opened an exported file in Excel.
- **Final outcome:** Users can download the list they are viewing ([64e092f](https://github.com/ChetanYadav34/KeepOrLapse/commit/64e092f26f4ac27f00d3a71ef8d47b7469fc4611)).

### Activity 3: Rejecting a broken first attempt

- **What happened:** My first try at the export used a free OpenRouter model inside Code0. It changed much more code than I asked for, and the result could not run.
- **What was wrong:** Claude's review of the output found these problems:
  - The service imported `listSubscriptions` from itself while also defining it.
  - The controller called a function that did not exist.
  - `/export` came after `/:id`, so "export" was treated as an id.
  - The link opened a React page instead of downloading a file.
  - The check for spreadsheet formulas, `[=+-\@]`, also matched digits, so it would have changed costs and dates.
- **What I did:** I stashed the attempt, switched Code0 to GitHub Copilot and gave it smaller steps with stricter rules.
- **Final outcome:** The second attempt only added lines to the existing files, and `subscriptionService.js` did not change.

### Activity 4: Testing the export

- **What I asked Code0 to do:** Add tests for the export without changing the existing ones, then run the whole suite.
- **How it helped:** It wrote four tests. They cover the download headers, matching filters, special characters and formulas, and an empty result.
- **Debugging:** The first run failed because one new test expected quotes around the file name in a header. The file name itself was correct, so Code0 fixed the test and ran the suite again.
- **What I checked myself:** I ran `npm test` myself.
- **Final outcome:** All 36 server tests and 8 client tests passed.
