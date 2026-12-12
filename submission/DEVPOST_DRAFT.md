# FieldSignal AI — From recurring incident to observed intervention outcome

**Recommended category:** Apps for Specialized Industries

**Potential bonus eligibility:** Best Agents (Rovo) and Best app with Atlassian MCP, subject to successful tenant validation. Codegeist rules allow at most one Grand Prize and one Bonus Prize per submission.

## Inspiration
Agricultural operations teams often encounter repeated equipment and field incidents. The challenge is not only diagnosing a new issue; it is remembering what happened the last time, which intervention was tried, and whether it actually worked. That evidence can be scattered across Jira issues, comments and individual memory.

## What it does
FieldSignal AI is an intervention outcome ledger for agricultural operations. It turns a Jira incident into a traceable loop: capture field context, compare similar past events, detect repeat failures, propose an evidence-backed next check, record human approval, and later capture the observed outcome for future incidents.

## How we built it
The app is built on Atlassian Forge. A Jira global page seeds a clearly labelled demonstration scenario and displays outcome-ledger metrics. A Jira issue panel reads the current issue, extracts structured context from labels and description, and compares it with historical event records with operator-reported outcomes in Forge Key-Value Store using a deterministic weighted matching algorithm. The FieldSignal Steward Rovo Agent exposes actions for incident analysis and operator-reported outcome recording; a `rovo:mcp` module also exposes these actions as reusable tools for custom agents and administrator-enabled external MCP clients. Human approvals and observed outcomes are added as Jira comments and stored in Forge KVS.

## What makes it different
FieldSignal is not a ticket summarizer or a generic chat interface. Its core feature is an **intervention outcome ledger**: an operational memory that links a field asset and symptom to the action previously taken and the observed result. It can flag when the same asset returns with a similar incident after an unchanged or worsened outcome, making a repeat-failure signal visible before another temporary fix is approved. It then asks the operator to capture a comparable measurement and later records whether the next intervention improved, stayed unchanged, or worsened the event. This creates a traceable learning loop instead of a one-off AI answer. Similarity weights and recurrence rules are explainable, and physical actions remain under qualified human control.

The demo's historical incidents and outcomes are synthetic. They demonstrate the workflow, not validated real-world agricultural performance. The current build does not claim live sensor ingestion, automated agronomy diagnosis, enterprise-wide Jira semantic search, or Confluence playbook retrieval.

## Technology
Atlassian Forge, Jira Cloud REST API, Forge Custom UI, React, Vite, Forge Bridge, Forge Resolver, Forge Key-Value Store, Rovo Agent/action modules, Rovo MCP, JavaScript and Node.js 24 runtime.

## Challenges
The main design challenge is to distinguish a useful historical match from a generic keyword match. FieldSignal uses structured agricultural context fields with explainable weights, and deliberately presents the score as a ranking aid rather than a probability. A second challenge is maintaining a safe human-in-the-loop workflow for operational actions.

## What's next
Confluence playbook grounding, Teamwork Graph context, time-series sensor evidence, and customer-specific evaluation with qualified agricultural operations experts.

## Demo data disclosure
The included demo seeder creates synthetic sample incidents and synthetic outcomes to make the workflow reproducible. These records are fictional and must be described as synthetic in the demo video.
