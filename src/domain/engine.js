const WEIGHTS = {
  crop: 18,
  stage: 10,
  zone: 8,
  asset: 28,
  symptom: 26,
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'after', 'before',
  'into', 'near', 'during', 'issue', 'field', 'reported', 'detected', 'when',
  'was', 'were', 'has', 'have', 'had', 'are', 'our', 'their', 'there', 'then',
  'pump', 'farm', 'block', 'crop', 'stage', 'asset', 'zone', 'symptom'
]);

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join(' ');
  const own = typeof node.text === 'string' ? node.text : '';
  const children = Array.isArray(node.content) ? node.content.map(adfToText).join(' ') : '';
  return `${own} ${children}`.trim();
}

export function labelsToContext(labels = [], description = '') {
  const context = {
    crop: '', stage: '', zone: '', asset: '', symptom: '', severity: 'medium'
  };
  for (const raw of labels || []) {
    const label = String(raw || '').toLowerCase();
    const match = label.match(/^(crop|stage|zone|asset|symptom|severity)-(.+)$/);
    if (match) context[match[1]] = match[2].replace(/-/g, ' ');
  }
  const text = String(description || '');
  for (const field of ['crop', 'stage', 'zone', 'asset', 'symptom', 'severity']) {
    if (!context[field]) {
      const re = new RegExp(`(?:^|\\n)\\s*${field}\\s*:\\s*([^\\n]+)`, 'i');
      const found = text.match(re);
      if (found) context[field] = found[1].trim().toLowerCase();
    }
  }
  return context;
}

function tokens(value) {
  return new Set(String(value || '').toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word)));
}

function jaccard(a, b) {
  const left = tokens(a);
  const right = tokens(b);
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const item of left) if (right.has(item)) intersection += 1;
  const union = new Set([...left, ...right]).size;
  return union ? intersection / union : 0;
}

export function scoreIncidentSimilarity(current, historical) {
  const oldContext = historical.context || {};
  let score = 0;
  let availableWeight = 0;
  for (const [field, weight] of Object.entries(WEIGHTS)) {
    const currentValue = String(current.context?.[field] || '').trim().toLowerCase();
    const oldValue = String(oldContext[field] || '').trim().toLowerCase();
    if (!currentValue || !oldValue) continue;
    availableWeight += weight;
    if (currentValue === oldValue) score += weight;
    else if (field === 'symptom' && (currentValue.includes(oldValue) || oldValue.includes(currentValue))) score += weight * 0.55;
  }
  const textSimilarity = jaccard(current.summary, historical.summary);
  const descriptionSimilarity = jaccard(current.description, historical.description);
  const textWeight = 10;
  if (current.summary || historical.summary) availableWeight += textWeight;
  score += Math.max(textSimilarity, descriptionSimilarity) * textWeight;
  if (!availableWeight) return 0;
  // Normalize against known comparable fields so missing metadata does not unfairly suppress a match.
  return Math.round((score / availableWeight) * 100);
}

function isPumpOrFlow(context, text = '') {
  const probe = `${context.symptom || ''} ${context.asset || ''} ${text}`.toLowerCase();
  return /pressure|flow|pump|irrigat|suction|filter/.test(probe);
}

function safeOutcome(value) {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'improved' || normalized === 'unchanged' || normalized === 'worsened') return normalized;
  return 'pending';
}

export function buildInterventionBrief(current, historicalRecords = []) {
  const matches = historicalRecords
    .map((record) => ({
      ...record,
      similarity: scoreIncidentSimilarity(current, record),
      outcome: safeOutcome(record.outcome),
    }))
    .filter((record) => record.similarity >= 35)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  const sameAsset = matches.filter((record) => {
    const currentAsset = String(current.context?.asset || '').toLowerCase();
    return currentAsset && currentAsset === String(record.context?.asset || '').toLowerCase();
  });
  const repeatedAssetEvents = sameAsset.length;
  const ineffectivePrior = sameAsset.filter((record) => ['unchanged', 'worsened'].includes(record.outcome));
  const successfulPrior = sameAsset.filter((record) => record.outcome === 'improved');
  const recurrence = repeatedAssetEvents >= 2 || (repeatedAssetEvents >= 1 && ineffectivePrior.length >= 1);

  let recommendation;
  let rationale;
  let measurement;
  let caution;

  if (isPumpOrFlow(current.context, `${current.summary || ''} ${current.description || ''}`)) {
    if (recurrence && ineffectivePrior.length) {
      recommendation = 'Pause repeat pressure resets. Inspect the upstream intake path, suction screen and line restriction; verify the pressure sensor against a known baseline before authorizing another repair.';
      rationale = 'The ledger contains a repeat event for the same asset with a previously unchanged or worsened outcome. Repeating the same quick fix is not evidence of resolution.';
      measurement = 'Capture inlet pressure, outlet pressure and flow rate before and after the approved inspection. Record the observation and timestamp in Jira.';
      caution = 'This is an operational triage hypothesis, not an engineering diagnosis. A qualified site technician must approve the inspection and any repair.';
    } else if (successfulPrior.length) {
      recommendation = 'Compare the current symptoms with the previously improved intervention, then verify that the same operating conditions still apply before reusing it.';
      rationale = 'A similar asset event has a recorded improved outcome. The earlier result is a useful lead, not a guarantee that it will work again.';
      measurement = 'Record the same before/after pressure and flow measurements used in the earlier successful event.';
      caution = 'Confirm the equipment model and site procedure with a qualified technician before acting.';
    } else {
      recommendation = 'Establish a baseline, inspect accessible filters and visible line restrictions, and collect the site-approved pump diagnostic readings before selecting an intervention.';
      rationale = 'No sufficiently strong historical outcome is available for this incident. The safest next step is to improve evidence quality rather than guess at a repair.';
      measurement = 'Record baseline pressure, outlet flow, asset identifier and the time the symptom was observed.';
      caution = 'Follow the site safety procedure and use a qualified technician for equipment inspection.';
    }
  } else {
    recommendation = 'Capture the affected crop or operational asset, growth stage, location, symptom onset and a measurable baseline. Compare with an approved site playbook before choosing an intervention.';
    rationale = matches.length
      ? 'Similar records exist, but the incident does not match a supported operational playbook closely enough for a prescriptive recommendation.'
      : 'There is no strong historical match. The system is deliberately withholding a specific intervention rather than inventing advice.';
    measurement = 'Record a before/after observation using the same measurement method and time window.';
    caution = 'For agronomic, chemical, food-safety or equipment decisions, obtain approval from the qualified specialist responsible for the site.';
  }

  const strongest = matches[0]?.similarity || 0;
  return {
    signal: recurrence ? 'REPEAT-FAILURE SIGNAL' : (matches.length ? 'HISTORICAL CONTEXT FOUND' : 'INSUFFICIENT HISTORY'),
    recurrence,
    topMatchScore: strongest,
    summary: current.summary,
    issueKey: current.issueKey,
    context: current.context,
    repeatedAssetEvents,
    ineffectivePriorCount: ineffectivePrior.length,
    successfulPriorCount: successfulPrior.length,
    recommendation,
    rationale,
    measurement,
    caution,
    matches: matches.map((record) => ({
      issueKey: record.issueKey,
      summary: record.summary,
      similarity: record.similarity,
      outcome: record.outcome,
      intervention: record.intervention || 'Not recorded',
      outcomeNote: record.outcomeNote || '',
      recordedAt: record.recordedAt || record.createdAt || null,
      source: record.source || 'Operator-reported record',
      isSynthetic: String(record.source || '').toLowerCase().includes('synthetic'),
    })),
    generatedAt: new Date().toISOString(),
    method: 'Deterministic weighted context matching + operator-reported outcome history; no black-box score is presented as a diagnosis.'
  };
}
