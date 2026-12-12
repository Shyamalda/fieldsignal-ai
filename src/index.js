import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { kvs, WhereConditions } from '@forge/kvs';
import { adfToText, labelsToContext, buildInterventionBrief } from './domain/engine.js';

const resolver = new Resolver();
const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]*-\d+$/;

function validateIssueKey(issueKey) {
  const value = String(issueKey || '').trim().toUpperCase();
  if (!ISSUE_KEY_RE.test(value)) throw new Error('Enter a valid Jira issue key, for example FARM-104.');
  return value;
}

function toAdf(text) {
  const lines = String(text || '').split('\n').filter(Boolean);
  return {
    type: 'doc',
    version: 1,
    content: lines.map((line) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: line }]
    }))
  };
}

async function readJiraIssue(issueKey) {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,priority,status,issuetype,created,project`
  );
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Jira could not read ${issueKey} (${response.status}). ${body.slice(0, 280)}`);
  }
  const issue = await response.json();
  const fields = issue.fields || {};
  return {
    issueKey: issue.key || issueKey,
    projectKey: fields.project?.key || issueKey.split('-')[0],
    summary: fields.summary || issueKey,
    description: adfToText(fields.description),
    labels: fields.labels || [],
    priority: fields.priority?.name || 'Unspecified',
    status: fields.status?.name || 'Unknown',
    issueType: fields.issuetype?.name || 'Issue',
    createdAt: fields.created || null,
  };
}

async function createJiraIssue(projectKey, summary, description, labels) {
  const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary,
        description: toAdf(description),
        issuetype: { name: 'Task' },
        labels,
      }
    })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Could not create a demo issue (${response.status}). Check the project key and confirm that the project has a Task issue type. ${body.slice(0, 360)}`);
  }
  return response.json();
}

async function addJiraComment(issueKey, lines) {
  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: toAdf(lines.join('\n')) })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`The FieldSignal record was saved, but Jira comment creation failed (${response.status}). ${body.slice(0, 240)}`);
  }
}

async function listHistory(projectKey) {
  const result = await kvs.query()
    .where('key', WhereConditions.beginsWith('history:'))
    .limit(100)
    .getMany();
  return (result.results || [])
    .map((row) => row.value)
    .filter((record) => !projectKey || record.projectKey === projectKey);
}

async function getAnalysis(issueKeyInput) {
  const issueKey = validateIssueKey(issueKeyInput);
  const issue = await readJiraIssue(issueKey);
  const savedContext = await kvs.get(`context:${issueKey}`);
  const parsedContext = labelsToContext(issue.labels, issue.description);
  const context = { ...parsedContext, ...(savedContext || {}) };
  const current = { ...issue, context };
  const history = await listHistory(issue.projectKey);
  const brief = buildInterventionBrief(current, history.filter((item) => item.issueKey !== issueKey));
  return { issue, brief };
}

async function saveOutcome({ issueKey: issueKeyInput, outcome, notes, source = 'Jira UI' }) {
  const issueKey = validateIssueKey(issueKeyInput);
  const normalizedOutcome = String(outcome || '').toLowerCase().trim();
  if (!['improved', 'unchanged', 'worsened'].includes(normalizedOutcome)) {
    throw new Error('Outcome must be improved, unchanged, or worsened.');
  }
  const cleanNotes = String(notes || '').trim();
  if (cleanNotes.length < 8) throw new Error('Add at least 8 characters of observed evidence before recording an outcome.');

  const issue = await readJiraIssue(issueKey);
  const savedContext = await kvs.get(`context:${issueKey}`);
  const context = { ...labelsToContext(issue.labels, issue.description), ...(savedContext || {}) };
  const record = {
    issueKey,
    projectKey: issue.projectKey,
    summary: issue.summary,
    description: issue.description,
    context,
    outcome: normalizedOutcome,
    intervention: (await kvs.get(`approved:${issueKey}`))?.action || 'Not captured',
    outcomeNote: cleanNotes,
    recordedAt: new Date().toISOString(),
    source,
  };
  const eventId = Date.now();
  await kvs.set(`history:${issueKey}:${eventId}`, record);
  await addJiraComment(issueKey, [
    '[FieldSignal] OBSERVED OUTCOME RECORDED',
    `Outcome: ${normalizedOutcome.toUpperCase()}`,
    `Evidence: ${cleanNotes}`,
    'This operator-reported observation is stored in the FieldSignal outcome ledger for future incident comparison.'
  ]);
  return { ok: true, record };
}

resolver.define('seedDemoScenario', async ({ payload }) => {
  const projectKey = String(payload?.projectKey || '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(projectKey)) {
    throw new Error('Enter a valid Jira project key (2–10 uppercase letters/numbers), for example FARM.');
  }
  const prior = await kvs.get(`demo:${projectKey}`);
  if (prior?.currentIssueKey) {
    return { alreadySeeded: true, ...prior };
  }

  const scenarios = [
    {
      summary: 'Historical: irrigation pressure restored after suction screen cleaning',
      description: 'Crop: rice\nStage: flowering\nZone: east block\nAsset: pump 07\nSymptom: low pressure\nSeverity: high\nField note: Flow recovered immediately after the suction screen was cleaned. Pressure was stable at the end of the shift.',
      labels: ['fieldsignal-demo', 'crop-rice', 'stage-flowering', 'zone-east-block', 'asset-pump-07', 'symptom-low-pressure', 'severity-high'],
      outcome: 'improved',
      intervention: 'Cleaned suction screen and verified pressure at the outlet.',
      outcomeNote: 'Flow returned to the normal site baseline and remained stable through the shift.'
    },
    {
      summary: 'Historical: repeat low pressure after temporary pressure reset',
      description: 'Crop: rice\nStage: flowering\nZone: east block\nAsset: pump 07\nSymptom: low pressure\nSeverity: high\nField note: Pressure returned briefly after a reset, then dropped again. No inlet inspection was recorded.',
      labels: ['fieldsignal-demo', 'crop-rice', 'stage-flowering', 'zone-east-block', 'asset-pump-07', 'symptom-low-pressure', 'severity-high'],
      outcome: 'unchanged',
      intervention: 'Temporary pressure reset only; no physical inspection recorded.',
      outcomeNote: 'Pressure dropped again within the next operating cycle. Temporary reset did not resolve the underlying issue.'
    },
    {
      summary: 'Historical: sediment found near intake during pump flow investigation',
      description: 'Crop: rice\nStage: flowering\nZone: east block\nAsset: pump 07\nSymptom: low flow and pressure fluctuation\nSeverity: high\nField note: Sediment was observed near the intake channel. Technician requested upstream inspection and a before/after flow check.',
      labels: ['fieldsignal-demo', 'crop-rice', 'stage-flowering', 'zone-east-block', 'asset-pump-07', 'symptom-low-pressure', 'severity-high'],
      outcome: 'improved',
      intervention: 'Intake path and suction screen inspected; obstruction removed under site procedure.',
      outcomeNote: 'Flow measurement returned to the documented baseline after the inspection.'
    }
  ];

  const createdHistorical = [];
  for (const scenario of scenarios) {
    const jiraIssue = await createJiraIssue(projectKey, scenario.summary, scenario.description, scenario.labels);
    const record = {
      issueKey: jiraIssue.key,
      projectKey,
      summary: scenario.summary,
      description: scenario.description,
      context: labelsToContext(scenario.labels, scenario.description),
      outcome: scenario.outcome,
      intervention: scenario.intervention,
      outcomeNote: scenario.outcomeNote,
      recordedAt: new Date().toISOString(),
      source: 'Clearly labelled synthetic demo history',
    };
    await kvs.set(`history:${jiraIssue.key}:${Date.now()}`, record);
    createdHistorical.push(jiraIssue.key);
  }

  const currentLabels = ['fieldsignal-demo', 'crop-rice', 'stage-flowering', 'zone-east-block', 'asset-pump-07', 'symptom-low-pressure', 'severity-high'];
  const currentDescription = 'Crop: rice\nStage: flowering\nZone: east block\nAsset: pump 07\nSymptom: low pressure with intermittent flow\nSeverity: high\nField note: Pressure dropped again after a temporary reset. Field officer reports possible sediment near the intake. Capture before/after pressure and flow readings before closing this incident.';
  const currentIssue = await createJiraIssue(
    projectKey,
    'CURRENT: recurring irrigation pressure drop at East Block',
    currentDescription,
    currentLabels
  );
  await kvs.set(`context:${currentIssue.key}`, labelsToContext(currentLabels, currentDescription));
  const result = {
    projectKey,
    historicalIssueKeys: createdHistorical,
    currentIssueKey: currentIssue.key,
    currentIssueUrl: currentIssue.self ? `${new URL(currentIssue.self).origin}/browse/${currentIssue.key}` : null,
    createdAt: new Date().toISOString(),
    demoOnly: true,
  };
  await kvs.set(`demo:${projectKey}`, result);
  return result;
});

resolver.define('analyzeIssue', async ({ payload, context }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  return getAnalysis(issueKey);
});

resolver.define('approveIntervention', async ({ payload }) => {
  const issueKey = validateIssueKey(payload?.issueKey);
  const action = String(payload?.action || '').trim();
  const rationale = String(payload?.rationale || '').trim();
  if (action.length < 15) throw new Error('The proposed intervention is too short to approve.');
  const approval = {
    action,
    rationale,
    approvedAt: new Date().toISOString(),
    approvalStatement: 'Approved by a human user in the Jira issue panel.'
  };
  await kvs.set(`approved:${issueKey}`, approval);
  await addJiraComment(issueKey, [
    '[FieldSignal] HUMAN-APPROVED INTERVENTION',
    `Action: ${action}`,
    `Rationale: ${rationale || 'Not supplied'}`,
    'Approval was recorded by a human user. FieldSignal does not execute physical or safety-critical work.'
  ]);
  return { ok: true, approval };
});

resolver.define('recordOutcome', async ({ payload }) => saveOutcome({
  issueKey: payload?.issueKey,
  outcome: payload?.outcome,
  notes: payload?.notes,
  source: 'Jira issue panel'
}));

resolver.define('getDashboard', async () => {
  const history = await listHistory();
  const improved = history.filter((record) => record.outcome === 'improved').length;
  const unchanged = history.filter((record) => record.outcome === 'unchanged').length;
  const worsened = history.filter((record) => record.outcome === 'worsened').length;
  const assets = new Map();
  for (const record of history) {
    const key = record.context?.asset || 'unknown';
    assets.set(key, (assets.get(key) || 0) + 1);
  }
  return {
    totalOutcomeRecords: improved + unchanged + worsened,
    improved,
    unchanged,
    worsened,
    trackedAssets: assets.size,
    recent: history.sort((a, b) => String(b.recordedAt || '').localeCompare(String(a.recordedAt || ''))).slice(0, 8)
  };
});

export async function analyzeFieldEventAction(payload, context) {
  console.log("[FieldSignal] ROVO_ANALYZE invoked");
  const issueKey = payload?.issueKey
    || payload?.context?.jira?.issueKey
    || payload?.context?.extension?.issue?.key
    || context?.extension?.issue?.key
    || context?.platformContext?.issueKey;
  const { issue, brief } = await getAnalysis(issueKey);
  return {
    issueKey: issue.issueKey,
    issueSummary: issue.summary,
    status: issue.status,
    priority: issue.priority,
    brief,
    instruction: 'Treat the brief as evidence-led triage support, not as an engineering or agronomic diagnosis. Ask for human verification.'
  };
}

export async function recordFieldOutcomeAction(payload, context) {
  console.log("[FieldSignal] ROVO_RECORD invoked");
  return saveOutcome({
    issueKey: payload?.issueKey
      || payload?.context?.jira?.issueKey
      || payload?.context?.extension?.issue?.key
      || context?.extension?.issue?.key
      || context?.platformContext?.issueKey,
    outcome: payload?.outcome,
    notes: payload?.notes,
    source: 'Rovo Agent action'
  });
}

export const handler = resolver.getDefinitions();
