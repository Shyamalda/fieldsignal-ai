import test from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, labelsToContext, scoreIncidentSimilarity, buildInterventionBrief } from '../src/domain/engine.js';

test('adfToText extracts nested Atlassian document text', () => {
  const input = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Pump pressure low' }] }] };
  assert.equal(adfToText(input), 'Pump pressure low');
});

test('labelsToContext extracts structured field labels', () => {
  const context = labelsToContext(['crop-rice', 'stage-flowering', 'asset-pump-07', 'symptom-low-pressure']);
  assert.equal(context.crop, 'rice');
  assert.equal(context.stage, 'flowering');
  assert.equal(context.asset, 'pump 07');
  assert.equal(context.symptom, 'low pressure');
});

test('same asset and symptom events receive a stronger similarity score', () => {
  const current = { summary: 'Recurring irrigation pressure drop', description: 'Pump pressure low', context: { crop: 'rice', stage: 'flowering', asset: 'pump 07', symptom: 'low pressure', zone: 'east block' } };
  const past = { summary: 'Historical low pressure at irrigation pump', description: 'Pump pressure low after sediment', context: { crop: 'rice', stage: 'flowering', asset: 'pump 07', symptom: 'low pressure', zone: 'east block' } };
  const unrelated = { summary: 'Leaf colour observation', description: 'Crop leaf colour changed', context: { crop: 'maize', stage: 'vegetative', asset: 'sprayer 02', symptom: 'leaf colour', zone: 'west block' } };
  assert.ok(scoreIncidentSimilarity(current, past) > scoreIncidentSimilarity(current, unrelated));
});

test('repeat ineffective asset intervention raises a repeat-failure signal', () => {
  const current = { issueKey: 'FARM-4', summary: 'Recurring irrigation pressure drop', description: 'Sediment near pump intake', context: { crop: 'rice', stage: 'flowering', asset: 'pump 07', symptom: 'low pressure', zone: 'east block' } };
  const history = [
    { issueKey: 'FARM-1', summary: 'Low pressure at pump 07', description: 'Pump pressure low', context: current.context, outcome: 'unchanged', intervention: 'Temporary reset', outcomeNote: 'Pressure dropped again' },
    { issueKey: 'FARM-2', summary: 'Irrigation pressure fluctuation', description: 'Pump pressure low', context: current.context, outcome: 'improved', intervention: 'Clean suction screen', outcomeNote: 'Flow returned to baseline' },
  ];
  const brief = buildInterventionBrief(current, history);
  assert.equal(brief.signal, 'REPEAT-FAILURE SIGNAL');
  assert.match(brief.recommendation, /upstream intake path/i);
  assert.equal(brief.ineffectivePriorCount, 1);
});


test('brief exposes an explicit top-match score and marks synthetic demo history', () => {
  const current = {
    issueKey: 'FARM-104',
    summary: 'Recurring irrigation pressure drop',
    description: 'Pump pressure low',
    context: { crop: 'rice', stage: 'flowering', asset: 'pump 07', symptom: 'low pressure', zone: 'east block' }
  };
  const historical = [{
    issueKey: 'FARM-101',
    summary: 'Historical irrigation pressure drop',
    description: 'Pump pressure low',
    context: { crop: 'rice', stage: 'flowering', asset: 'pump 07', symptom: 'low pressure', zone: 'east block' },
    outcome: 'unchanged',
    source: 'Clearly labelled synthetic demo history'
  }];
  const brief = buildInterventionBrief(current, historical);
  assert.equal(brief.topMatchScore, 100);
  assert.equal(brief.matches[0].isSynthetic, true);
  assert.equal(buildInterventionBrief(current, []).topMatchScore, 0);
});
