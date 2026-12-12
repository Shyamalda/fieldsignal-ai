# Submission readiness checklist

## Must pass before submission

- [ ] `npm install` completes without dependency errors.
- [ ] `npm test` passes all unit tests.
- [ ] `forge register fieldsignal-ai` has been run exactly once and app ID appears in `manifest.yml`.
- [ ] `forge lint` reports no blocking issues.
- [ ] App deploys to development environment.
- [ ] App installs on the intended Jira Cloud site.
- [ ] FieldSignal AI appears under Jira Apps.
- [ ] Demo scenario seeder creates three historical issues and one current issue.
- [ ] Current issue panel loads issue key and details.
- [ ] Similar historical cases are displayed with their synthetic outcomes.
- [ ] Approval action creates a Jira comment.
- [ ] Outcome action saves to KVS and creates a Jira comment.
- [ ] The Rovo agent appears and `analyze-field-event` works. Do not claim Rovo bonus eligibility until verified.
- [ ] Video shows the complete workflow end-to-end.
- [ ] Demo clearly labels sample records as synthetic.
- [ ] Devpost submission includes category, description, built-with list, screenshots, public demo video and code link as required.

## Evidence to capture

- Jira Apps menu showing FieldSignal AI.
- Global page with demo ledger metrics.
- Current Jira issue with FieldSignal analysis.
- Similar historical issues and recurrence signal.
- Jira comment for human-approved intervention.
- Jira comment and ledger state for recorded outcome.
- Rovo conversation invoking the analysis action, if available.
