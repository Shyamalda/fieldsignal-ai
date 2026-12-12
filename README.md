# FieldSignal AI — Intervention Outcome Ledger

**Recommended category: Apps for Specialized Industries | Solo Forge project**

**Potential bonus paths:** Best Agents (Rovo) and Best app with Atlassian MCP. A single submission can win at most one Grand Prize and one Bonus Prize; the presence of modules does not guarantee either award.

FieldSignal is an evidence-first incident memory layer for agricultural operations teams. It connects the current Jira incident to prior field events, compares structured context (crop, growth stage, zone, asset, symptom), surfaces earlier interventions and their recorded outcomes, highlights repeat failures, and asks a human to approve the next operational check. Later, the field team records whether the intervention improved, stayed unchanged, or worsened the situation. That operator-reported observation becomes reusable memory for the next incident.

This is deliberately not a generic AI ticket summarizer. Its differentiator is the **intervention outcome loop**: incident → comparable history → evidence → human-approved action → measured outcome → future learning.

## What is implemented

- Jira global command centre with a demo-scenario seeder and outcome-ledger snapshot.
- Jira issue panel with field context, explainable similarity matches, recurrence signal, recommendation, approval logging, and outcome recording.
- Rovo Agent (`FieldSignal Steward`) with two callable actions, plus a Rovo MCP module exposing those actions as reusable tools.
- Forge Key-Value Store persistence for context, append-only outcome events, demo seed marker and the latest approved intervention.
- Jira REST API reads, issue creation for the clearly labelled demo, and audit comments for approved actions/outcomes.
- Deterministic weighted context matching; no model-generated similarity is passed off as a probability or diagnosis.
- Unit tests for context extraction, similarity scoring and repeat-failure detection.

## Technology stack

- Atlassian Forge, Jira Cloud, Forge Custom UI (React + Vite + `@forge/bridge`)
- Forge Resolver (`@forge/resolver`) and Forge API (`@forge/api`)
- Forge Key-Value Store (`@forge/kvs`)
- Rovo Agent + Forge action modules
- JavaScript / Node.js 24 runtime
- Node built-in test runner (`node --test`)

No Gemini API key, external database, external hosting, or external network egress is required for the current implementation. Rovo provides the conversational interface; the recurrence scoring is a deterministic, inspectable algorithm.

## Requirements

1. Node.js 22 or 24 locally (Node.js 24 is recommended for the Forge runtime).
2. npm.
3. Atlassian account with permission to use Forge and install apps in a Jira Cloud site.
4. A Jira Cloud project where your account can create issues.
5. Latest Forge CLI.

## Start here

Read [`START_HERE_HI.md`](START_HERE_HI.md) for the step-by-step Hinglish setup guide.

## Install and deploy on macOS

Use Node.js 22 or 24. From Terminal, open this project folder and run the one-command setup script:

```bash
./setup-and-deploy.sh
```

The script installs root and React UI dependencies, builds the Custom UI bundle, runs the unit tests, installs the Forge CLI, asks you to authenticate with Atlassian, registers the app once (only if the manifest has no app ID), runs `forge lint`, deploys to the development environment, and asks for your Jira Cloud site hostname to install the app.

For manual setup, run:

```bash
npm install
npm --prefix static/field-ui install
npm run build:ui
npm test
npm install -g @forge/cli@latest
forge login
forge register fieldsignal-ai  # run exactly once, only before an app ID exists
forge lint
forge deploy -e development
forge install -e development --product Jira --site YOUR-SITE.atlassian.net
```

`forge register` creates an Atlassian app ID and writes it into `manifest.yml`. Do not run `forge register` a second time for this app: registering again creates a new app ID and disconnects the app from its previous installations/storage.

When the CLI asks for scopes/permissions, review and approve the requested Jira read/write and app-storage scopes. Then reload Jira.

To update after changing code:

```bash
npm test
forge lint
forge deploy -e development
```

If Forge reports that the app needs a new installation consent after a scope change, follow the CLI prompt or reinstall the development app.

## End-to-end demo

1. In Jira, open **Apps → FieldSignal AI**.
2. Enter a Jira project key where you can create Task issues, e.g. `FARM`.
3. Select **Create demo scenario in Jira**. The app creates three synthetic historical incidents and one current incident. The sample records are explicitly labelled `fieldsignal-demo`; they are fictional test data, not real farm observations.
4. Open the current incident from the link shown by the app.
5. Open the **FieldSignal Intelligence** issue panel and select **Analyze this incident**.
6. Show the repeat-failure signal, similar historical issues, outcome status, recommended next check, measurement guidance and safety caveat.
7. Select **Approve & log this proposed action**. This adds an audit comment and records a human approval; it does not operate physical equipment.
8. Record an observed outcome (improved / unchanged / worsened) with operator-provided evidence notes. FieldSignal saves it to Forge KVS and posts a Jira comment.
9. Run the analysis again on a similar event to show how the outcome ledger can inform future comparisons.

The demo seeder currently creates Jira issues with issue type `Task`. Use a Jira project where your user can create Task issues. If your project uses a different standard issue type, the issue type name needs a small configuration change in `src/index.js` before running the demo.

## Rovo Agent

After installation and deployment, open Rovo in Jira and look for **FieldSignal Steward**. The app also declares a `rovo:mcp` module that exposes the same actions to custom Rovo agents and, where enabled by a site/org admin, external MCP-compatible clients. The agent can call:

- `analyze-field-event`: retrieve a Jira issue and compare it with the outcome ledger.
- `record-field-outcome`: persist an operator-reported outcome after the user explicitly provides it.

Rovo availability depends on the Atlassian plan/site and the workspace's Rovo enablement. If Rovo is unavailable in the development tenant, the Jira issue panel remains the core functioning experience. Do not claim Rovo Agent or MCP functionality is working until the agent appears and its action is demonstrated in the tenant. External MCP exposure requires a site/org admin to enable the app tools in Atlassian Administration. The `app.rovo` discovery metadata is already included for the Jan 5, 2027 manifest requirement.

## Project structure

```text
fieldsignal-ai/
├── manifest.yml
├── START_HERE_HI.md
├── package.json
├── src/
│   ├── index.js                 # Forge resolver, Jira API, KVS, Rovo actions
│   └── domain/engine.js         # Explainable similarity + outcome logic
├── static/field-ui/
│   ├── src/App.jsx              # React command centre + issue intelligence
│   ├── src/styles.css           # Responsive product UI
│   └── vite.config.js           # Custom UI production build
├── test/engine.test.js
├── docs/                        # Architecture + Hinglish walkthrough
└── submission/                  # Devpost draft, demo script, checklist
```

## Safety and truthful demo claims

- FieldSignal is an operational evidence and triage aid, not an agronomy or engineering diagnosis.
- Synthetic demo history must be identified as synthetic in the demo and submission.
- Never enter sensitive personal data, private farm/customer data or confidential operational data into a public demo without permission.
- Physical repair, chemical treatment, food-safety and other consequential actions require qualified human review.
- Similarity scores are ranking signals based on known fields, not probabilities.
- The app does not autonomously control pumps, irrigation, machinery or other physical systems.

## Important deployment boundary

The source, frontend and demo assets are prepared here. The app still needs to be registered, deployed and installed through your Atlassian account. The setup script performs the steps it can, but you must complete Atlassian login, approve scopes, and provide your Jira site hostname. Never share your Atlassian password or API token in chat. The first Forge registration must happen exactly once for this project.
