# Build and release notes

## Implemented in this starter release

- Jira global-page command centre and issue panel built with Forge Custom UI (React + Vite).
- Jira issue read, synthetic demo issue creation, and audit comments through the Jira REST API.
- Forge KVS-backed intervention history and approval/outcome records.
- Explainable weighted context similarity and repeat-failure signal in `src/domain/engine.js`.
- Rovo Agent with callable incident-analysis and outcome-recording actions.
- Rovo MCP module exposing the same two actions as reusable tools; external MCP-client exposure still requires administrator enablement.
- Human-in-the-loop approval; no physical equipment control or automatic repair.
- Unit tests for text extraction, context mapping, similarity ranking, and recurrence detection.

## Originality and entrant contribution

The current package is an AI-assisted starter implementation. Before entering it, the entrant must review and understand the code, make the product decisions and creative contributions their own, validate the problem with real domain insight, and confirm the ownership/assistance terms with the organizers if uncertain. Do not claim sole authorship of work that you did not create or own. The official rules require an entrant-owned original submission and specify conditions for third-party technical assistance.

## Deliberate scope boundaries

This release does not contain real sensor ingestion, image diagnosis, live farm/customer data, Confluence search, enterprise-wide Jira semantic indexing, or production agronomy recommendations. Those would require real data sources, permissions, expert validation, and additional implementation. Do not claim these features in the submission unless they are subsequently implemented and tested.

## Claims to make only after tenant validation

- Forge deployment and installation completed.
- Jira global page and issue panel render correctly in the target tenant.
- Rovo Agent and both actions appear and execute successfully.
- Rovo MCP tools are visible to a custom Rovo agent; external MCP client access is only claimed after an administrator enables it and a client connection is tested.
- The first-300 eligible-submission swag condition is met (organizer-side eligibility must be confirmed).

## Local validation

```bash
npm test
npm --prefix static/field-ui install
npm run build:ui
```

Then complete account-specific validation using `./setup-and-deploy.sh` and follow `submission/VALIDATION_CHECKLIST.md`.
