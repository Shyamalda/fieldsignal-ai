# Architecture and product rationale

## Product thesis

Agricultural operations teams repeatedly diagnose the same equipment and field symptoms, but the evidence of what was tried and whether it worked is often fragmented across tickets, comments and staff memory. FieldSignal creates a small, auditable intervention memory layer attached to Jira.

## Unique workflow

1. **Capture context** — Jira labels and description provide crop, stage, zone, asset, symptom and severity.
2. **Compare history** — Forge KVS stores historical event records with operator-reported outcomes. A weighted deterministic similarity algorithm ranks comparable cases.
3. **Detect repeat failure** — the system checks whether the same asset has had repeated similar incidents, especially when a previous outcome was unchanged or worsened.
4. **Propose a next check** — the recommendation favors evidence collection and upstream investigation over repeating a temporary fix.
5. **Require human approval** — a user explicitly logs acceptance in Jira. No physical system is controlled.
6. **Verify outcome** — a human records improved / unchanged / worsened with notes. The result is persisted and appears as a Jira comment.

## Component map

- `jira:globalPage`: demo seeder and portfolio-level outcome snapshot.
- `jira:issuePanel`: per-issue analysis, evidence, approval and outcome capture.
- `rovo:agent`: FieldSignal Steward conversational entry point.
- `rovo:mcp`: exposes both FieldSignal actions as reusable tools for custom agents and admin-enabled external MCP clients.
- `action`: reusable functions exposed to the Rovo agent.
- `src/domain/engine.js`: pure functions for context extraction, weighted similarity and brief generation.
- `src/index.js`: Forge resolver, Jira REST calls, demo seeding and KVS persistence.
- `static/field-ui/src/App.jsx`: React Custom UI command centre and per-issue incident experience.
- `static/field-ui/src/styles.css`: Responsive visual system.
- `static/field-ui/vite.config.js`: Vite build configuration for the Forge Custom UI resource.

## Frontend and host integration

The interface is built as Forge Custom UI with React and Vite. `@forge/bridge` reads Jira extension context and invokes backend resolver methods. The same resource is used by the Jira global page and issue panel; the UI switches between command-centre and issue-specific views based on the host context.

## Similarity model

| Field | Weight |
|---|---:|
| Asset | 28 |
| Symptom | 26 |
| Crop | 18 |
| Growth stage | 10 |
| Zone | 8 |
| Summary/description token overlap | 10 |

The score normalizes over the fields that are present on both records. It is a ranking aid, not a calibrated probability. The top-five filter uses a minimum score of 35 to avoid showing irrelevant history.

## Repeat-failure logic

The app raises `REPEAT-FAILURE SIGNAL` when it finds at least two similar past events for the same asset, or at least one same-asset event with an unchanged/worsened outcome. Where prior operator-reported outcomes indicate that attempts have not resolved the issue, the recommendation asks the user to investigate upstream causes and record comparable before/after measurements.

## Rovo tool exposure

The app exposes its two Forge actions through `rovo:mcp` so custom Rovo agents can invoke them as tools. Third-party MCP clients require a site/org administrator to enable external exposure for the installed app. `app.rovo` discovery metadata is included to satisfy the manifest requirement scheduled to apply from Jan 5, 2027.

## Data model

- `history:<ISSUE-KEY>:<EVENT-ID>` — append-only operator-reported outcome event; multiple observations for one issue are retained.
- `context:<ISSUE-KEY>` — structured context captured for an active event.
- `approved:<ISSUE-KEY>` — latest human-approved intervention.
- `demo:<PROJECT-KEY>` — demo seeding marker and created issue keys.

Forge KVS scopes data to the app installation. The current `listHistory` implementation reads up to 100 ledger records per query; this is a demo/MVP bound, not a claim of unlimited production-scale history. The app does not send Jira issue content to a third-party LLM provider.

## Security and failure handling

- Jira requests use the current user context so Jira's permission model applies.
- Issue keys and project keys are validated before API calls.
- The app requests only `read:jira-work`, `write:jira-work` and `storage:app` scopes.
- Writes are explicit user actions. Outcome recording requires an allowed outcome value and at least eight characters of human-provided notes.
- The app logs approval and outcome records as Jira comments.
- If Jira issue creation fails, the UI shows the API error text to help resolve project/issue-type configuration.

## Limits and future work (do not claim as shipped)

- The current version compares incidents in the FieldSignal ledger; it does not perform enterprise-wide semantic search over all Jira issues.
- The initial seed workflow creates synthetic Jira issues for a reproducible demo.
- Confluence playbook search, Teamwork Graph data ingestion, photo evidence, geospatial analysis and time-series sensor integration are not implemented in this version. Rovo MCP tool exposure is declared, but the tenant-side agent and external-client connection still require installation and testing.
- Production deployment would require customer-specific agronomy playbooks, data governance, retention policies and evaluation with field experts.
