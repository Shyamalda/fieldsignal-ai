import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { invoke, view } from '@forge/bridge';

const Icon = ({ name, size = 18 }) => {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    leaf: <><path d="M20.5 3.5C12 3.5 5 6.5 5 13c0 3 2.2 5 5 5 6.5 0 9.5-7 10.5-14.5Z"/><path d="M3.5 21c2.5-5 6.5-8 12-11"/></>,
    pulse: <><path d="M3 12h4l2.2-6 4.1 12 2.2-6H21"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    alert: <><path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4m0 3h.01"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    activity: <><path d="M3 12h4l2-7 4 14 2-7h6"/></>,
    sprout: <><path d="M12 21v-9"/><path d="M12 13C5 13 4 8 4 5c5 0 8 2 8 8ZM12 10c0-5 3-7 8-7 0 5-2 8-8 8"/></>,
    external: <><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></>,
    shield: <><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></>,
  };
  return <svg {...common}>{paths[name] || paths.leaf}</svg>;
};

const Field = ({ label, value }) => (
  <div className="field-chip"><span>{label}</span><strong>{value || 'Not captured'}</strong></div>
);

const Metric = ({ label, value, note, icon, tone = 'green' }) => (
  <div className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon name={icon} size={19} /></div>
    <div className="metric-label">{label}</div>
    <div className="metric-value">{value}</div>
    <div className="metric-note">{note}</div>
  </div>
);

const StatusPill = ({ children, kind = 'neutral' }) => <span className={`status-pill ${kind}`}>{children}</span>;

function Dashboard({ dashboard, projectKey, setProjectKey, seed, loading, seedResult }) {
  const total = dashboard?.totalOutcomeRecords ?? 0;
  const rate = total ? Math.round((dashboard.improved / total) * 100) : 0;
  const recent = dashboard?.recent || [];
  return (
    <div className="page-grid">
      <main className="main-column">
        <div className="eyebrow"><span className="eyebrow-dot" /> FIELD OPERATIONS INTELLIGENCE</div>
        <div className="page-heading-row">
          <div>
            <h1>Operational memory, <em>made actionable.</em></h1>
            <p className="lead">Stop repeating fixes that never worked. Connect every field incident to the evidence and outcomes that came before it.</p>
          </div>
          <StatusPill kind="live">JIRA CONNECTED</StatusPill>
        </div>

        <section className="metric-grid">
          <Metric label="Outcome records" value={total} note="Demo + operator-reported records" icon="layers" tone="green" />
          <Metric label="Improved" value={dashboard?.improved ?? 0} note="Recorded positive outcomes" icon="check" tone="mint" />
          <Metric label="Needs attention" value={(dashboard?.unchanged ?? 0) + (dashboard?.worsened ?? 0)} note="Unchanged or worsened" icon="alert" tone="amber" />
          <Metric label="Reported improvement" value={`${rate}%`} note="Among logged records" icon="pulse" tone="blue" />
        </section>

        <section className="panel demo-panel">
          <div className="panel-kicker">REPRODUCIBLE DEMO</div>
          <div className="panel-title-row">
            <div>
              <h2>Run the field incident simulation</h2>
              <p>Create a Jira-native story with three past events and one recurring incident. The historical outcomes are explicitly synthetic.</p>
            </div>
            <div className="panel-orb"><Icon name="sprout" size={25} /></div>
          </div>
          <div className="seed-controls">
            <label htmlFor="projectKey">Jira project key</label>
            <div className="seed-input-row">
              <input id="projectKey" value={projectKey} onChange={(e) => setProjectKey(e.target.value.toUpperCase())} placeholder="e.g. FARM" maxLength={10} />
              <button className="btn btn-primary" onClick={seed} disabled={loading || projectKey.trim().length < 2}>
                {loading ? <span className="spinner" /> : <Icon name="plus" size={16} />}
                Create demo story
              </button>
            </div>
            <span className="helper">Use a Jira project where your account can create Task issues.</span>
          </div>
          {seedResult && (
            <div className="seed-result">
              <div className="result-head"><StatusPill kind="success">{seedResult.alreadySeeded ? 'ALREADY CREATED' : 'DEMO CREATED'}</StatusPill><strong>{seedResult.projectKey}</strong></div>
              <div className="result-keys"><span>History: {(seedResult.historicalIssueKeys || []).join(' · ')}</span><span>Current: <strong>{seedResult.currentIssueKey}</strong></span></div>
              {seedResult.currentIssueUrl && <a href={seedResult.currentIssueUrl} target="_blank" rel="noreferrer" className="text-link">Open current Jira incident <Icon name="external" size={14} /></a>}
            </div>
          )}
          <div className="synthetic-note"><Icon name="shield" size={15} /> Synthetic test records only. Never present them as real farm observations.</div>
        </section>

        <section className="panel workflow-panel">
          <div className="panel-kicker">THE FIELD SIGNAL LOOP</div>
          <h2>From incident to institutional memory</h2>
          <div className="workflow-steps">
            {[
              ['01', 'Capture', 'Crop · stage · zone · asset'],
              ['02', 'Compare', 'Find prior field events'],
              ['03', 'Decide', 'Evidence + human approval'],
              ['04', 'Verify', 'Record what actually changed'],
              ['05', 'Remember', 'Reuse observed outcomes'],
            ].map((step, i) => <div className="workflow-step" key={step[0]}><span className="step-number">{step[0]}</span><strong>{step[1]}</strong><small>{step[2]}</small>{i < 4 && <span className="step-arrow"><Icon name="arrow" size={15} /></span>}</div>)}
          </div>
        </section>
      </main>

      <aside className="side-column">
        <section className="side-card recent-card">
          <div className="side-card-head"><div><span className="panel-kicker">OUTCOME MEMORY</span><h3>Recent outcome records</h3></div><div className="mini-icon"><Icon name="clock" /></div></div>
          {recent.length ? <div className="record-list">{recent.map((record) => <div className="record-row" key={record.issueKey}><div className="record-dot" /><div className="record-main"><strong>{record.issueKey}</strong><span>{record.summary}</span><small>{record.context?.asset || 'Asset not tagged'} · {record.context?.symptom || 'Symptom not tagged'}</small></div><div className="match-badges">{String(record.source || '').toLowerCase().includes('synthetic') && <StatusPill kind="neutral">DEMO</StatusPill>}<StatusPill kind={record.outcome === 'improved' ? 'success' : record.outcome === 'worsened' ? 'danger' : 'warning'}>{record.outcome}</StatusPill></div></div>)}</div> : <div className="empty-state"><div className="empty-icon"><Icon name="layers" size={22} /></div><strong>No outcome records yet</strong><span>Run the demo or record a field outcome from a Jira issue.</span></div>}
          <div className="side-foot"><span>{dashboard?.trackedAssets ?? 0} tracked assets</span><span>Forge KVS</span></div>
        </section>
        <section className="quote-card">
          <div className="quote-mark">“</div>
          <p>A closed ticket tells you work stopped. An observed outcome tells you whether the work helped.</p>
          <span>THE FIELDSIGNAL PRINCIPLE</span>
        </section>
        <section className="side-card guardrail-card">
          <div className="guardrail-title"><Icon name="shield" size={18} /> Human-in-the-loop by design</div>
          <p>FieldSignal does not control equipment or prescribe chemical treatment. People approve actions and record observations.</p>
        </section>
      </aside>
    </div>
  );
}

function IncidentView({ issueKey, siteUrl, analysis, setAnalysis, analyze, approve, record, loading, outcome, setOutcome, outcomeNotes, setOutcomeNotes }) {
  const brief = analysis?.brief;
  const issue = analysis?.issue;
  return (
    <div className="incident-page">
      <div className="eyebrow"><span className="eyebrow-dot" /> INCIDENT INTELLIGENCE / {issueKey}</div>
      <div className="incident-title-row">
        <div><h1>Field incident <em>workspace.</em></h1><p className="lead">A traceable decision brief for this Jira issue.</p></div>
        <a className="btn btn-quiet" href={`${siteUrl}/browse/${issueKey}`} target="_blank" rel="noreferrer">View in Jira <Icon name="external" size={15} /></a>
      </div>

      <section className="issue-banner">
        <div className="issue-mark"><Icon name="activity" size={22} /></div>
        <div className="issue-copy"><div className="issue-keyline"><span>{issueKey}</span><span className="issue-divider">/</span><span>{issue?.status || 'Jira issue'}</span><span className="issue-divider">/</span><span>{issue?.priority || 'Priority not set'}</span></div><h2>{issue?.summary || 'Load this issue to inspect its field context'}</h2></div>
        <button className="btn btn-primary" onClick={analyze} disabled={loading}>{loading ? <span className="spinner" /> : <Icon name="search" size={16} />} Analyze incident</button>
      </section>

      {!brief ? <div className="empty-analysis"><div className="empty-icon large"><Icon name="pulse" size={28} /></div><h3>Waiting for incident analysis</h3><p>FieldSignal will compare this issue with prior recorded outcomes and surface evidence before suggesting a next check.</p><button className="btn btn-primary" onClick={analyze} disabled={loading}>Run evidence analysis <Icon name="arrow" size={16} /></button></div> : (
        <>
          <section className={`signal-banner ${brief.recurrence ? 'signal-warning' : 'signal-neutral'}`}>
            <div className="signal-symbol"><Icon name={brief.recurrence ? 'alert' : 'pulse'} size={23} /></div>
            <div className="signal-copy"><span className="panel-kicker">FIELD SIGNAL</span><h2>{brief.signal}</h2><p>{brief.rationale}</p></div>
            <div className="signal-score"><strong>{brief.topMatchScore}%</strong><span>top match score</span></div>
          </section>

          <div className="incident-grid">
            <main className="incident-main">
              <section className="panel context-panel">
                <div className="section-head"><div><span className="panel-kicker">01 / STRUCTURED CONTEXT</span><h3>What happened, where?</h3></div><StatusPill kind="neutral">JIRA SOURCE</StatusPill></div>
                <div className="field-grid">
                  <Field label="Crop" value={brief.context.crop} />
                  <Field label="Growth stage" value={brief.context.stage} />
                  <Field label="Zone" value={brief.context.zone} />
                  <Field label="Asset" value={brief.context.asset} />
                  <Field label="Symptom" value={brief.context.symptom} />
                  <Field label="Severity" value={brief.context.severity} />
                </div>
              </section>

              <section className="panel history-panel">
                <div className="section-head"><div><span className="panel-kicker">02 / OUTCOME MEMORY</span><h3>Comparable field events</h3></div><span className="count-badge">{brief.matches.length} matches</span></div>
                {brief.matches.length ? <div className="match-list">{brief.matches.map((match) => <article className="match-card" key={match.issueKey}>
                  <div className="match-top"><div><strong>{match.issueKey}</strong><span className="match-title">{match.summary}</span></div><div className="match-badges">{match.isSynthetic && <StatusPill kind="neutral">SYNTHETIC DEMO</StatusPill>}<StatusPill kind={match.outcome === 'improved' ? 'success' : match.outcome === 'worsened' ? 'danger' : 'warning'}>{match.outcome}</StatusPill></div></div>
                  <div className="similarity-row"><span>Context similarity</span><strong>{match.similarity}%</strong></div><div className="similarity-track"><span style={{ width: `${match.similarity}%` }} /></div>
                  <div className="match-detail"><span><b>Intervention</b>{match.intervention}</span><span><b>Recorded evidence</b>{match.outcomeNote || 'No outcome note supplied'}</span></div>
                  <a href={`${siteUrl}/browse/${match.issueKey}`} target="_blank" rel="noreferrer" className="text-link">Open source issue <Icon name="external" size={13} /></a>
                </article>)}</div> : <div className="empty-inline">No strong historical match was found. FieldSignal is intentionally withholding a specific fix instead of inventing one.</div>}
              </section>
            </main>

            <aside className="incident-side">
              <section className="recommendation-card">
                <div className="recommendation-header"><div className="recommendation-icon"><Icon name="sprout" size={20} /></div><span>03 / NEXT BEST CHECK</span></div>
                <h3>Investigate before repeating.</h3>
                <p className="recommendation-main">{brief.recommendation}</p>
                <div className="measure-box"><span>MEASURE TO VERIFY</span><p>{brief.measurement}</p></div>
                <div className="caution-box"><Icon name="shield" size={15} /><p>{brief.caution}</p></div>
                <button className="btn btn-primary full" onClick={approve} disabled={loading}><Icon name="check" size={16} /> Approve & log proposed action</button>
                <small className="approval-note">Human approval is recorded in Jira. No physical equipment action is executed.</small>
              </section>

              <section className="panel verify-panel">
                <div className="panel-kicker">04 / CLOSE THE LOOP</div>
                <h3>Did it actually work?</h3>
                <p>After a field specialist observes the result, record the outcome. It becomes reusable evidence for future incidents.</p>
                <div className="outcome-options">
                  {['improved', 'unchanged', 'worsened'].map((value) => <button key={value} className={`outcome-option ${outcome === value ? `selected ${value}` : ''}`} onClick={() => setOutcome(value)}>{value}</button>)}
                </div>
                <label htmlFor="outcomeNotes">Observed evidence</label>
                <textarea id="outcomeNotes" value={outcomeNotes} onChange={(e) => setOutcomeNotes(e.target.value)} placeholder="What changed? Add the observed evidence, measurement and time window…" rows={4} />
                <button className="btn btn-dark full" onClick={record} disabled={loading || outcomeNotes.trim().length < 8}>Record observed outcome <Icon name="arrow" size={16} /></button>
              </section>
            </aside>
          </div>
        </>
      )}
      <div className="method-note"><Icon name="shield" size={15} /><span>Transparent method: weighted context matching ranks historical records. Scores are not probabilities or diagnoses. Operational decisions require qualified human review.</span></div>
    </div>
  );
}

function IssuePicker({ value, setValue, openIssue, loading }) {
  return (
    <div className="issue-picker-wrap">
      <section className="panel issue-picker-card">
        <div className="eyebrow"><span className="eyebrow-dot" /> INCIDENT INTELLIGENCE</div>
        <h1>Open a field <em>incident.</em></h1>
        <p className="lead">Enter a Jira issue key to compare it with FieldSignal's historical intervention outcomes.</p>
        <label htmlFor="incidentIssueKey">Jira issue key</label>
        <div className="seed-input-row">
          <input
            id="incidentIssueKey"
            value={value}
            onChange={(event) => setValue(event.target.value.toUpperCase())}
            placeholder="e.g. FPD-4"
            maxLength={32}
          />
          <button className="btn btn-primary" type="button" onClick={openIssue} disabled={loading || !value.trim()}>
            <Icon name="arrow" size={16} /> Open incident
          </button>
        </div>
        <span className="helper">Enter any valid Jira issue key to analyze its field context.</span>
      </section>
    </div>
  );
}

export default function App() {
  const [hostContext, setHostContext] = useState(null);
  const [activeView, setActiveView] = useState('command');
  const [selectedIssueKey, setSelectedIssueKey] = useState('');
  const [issueInput, setIssueInput] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [seedResult, setSeedResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [outcome, setOutcome] = useState('improved');
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    view.getContext().then((ctx) => {
      setHostContext(ctx);
      setProjectKey(ctx?.extension?.project?.key || ctx?.platformContext?.projectKey || '');
      const contextualIssueKey = ctx?.extension?.issue?.key || ctx?.platformContext?.issueKey || '';
      if (contextualIssueKey) {
        setSelectedIssueKey(contextualIssueKey);
        setIssueInput(contextualIssueKey);
        setActiveView('incident');
      }
    }).catch((err) => setError(err.message || 'Could not read Jira context.'));
  }, []);

  const issueKey = hostContext?.extension?.issue?.key
    || hostContext?.platformContext?.issueKey
    || selectedIssueKey;
  const siteUrl = hostContext?.siteUrl || '';

  useEffect(() => {
    if (activeView === 'command') invoke('getDashboard', {}).then(setDashboard).catch((err) => setError(err.message || 'Could not load outcome ledger.'));
  }, [activeView, issueKey]);

  const run = useCallback(async (task) => {
    setLoading(true);
    setError('');
    setNotice('');
    try { await task(); }
    catch (err) { setError(err?.message || 'Something went wrong. Check Forge logs for details.'); }
    finally { setLoading(false); }
  }, []);

  const seed = () => run(async () => {
    const result = await invoke('seedDemoScenario', { projectKey });
    setSeedResult(result);
    setNotice(result.alreadySeeded ? 'A demo scenario already exists for this project.' : 'Four Jira demo issues created successfully.');
    setDashboard(await invoke('getDashboard', {}));
  });

  const analyze = () => run(async () => {
    const result = await invoke('analyzeIssue', { issueKey });
    setAnalysis(result);
    setNotice('Current incident compared with the FieldSignal outcome ledger.');
  });

  const approve = () => run(async () => {
    if (!analysis?.brief) throw new Error('Run the incident analysis before approving an action.');
    await invoke('approveIntervention', { issueKey, action: analysis.brief.recommendation, rationale: analysis.brief.rationale });
    setNotice('Human approval logged in Jira. No physical action was executed.');
  });

  const record = () => run(async () => {
    await invoke('recordOutcome', { issueKey, outcome, notes: outcomeNotes });
    setOutcomeNotes('');
    setNotice('Observed outcome saved to the FieldSignal ledger and added to Jira history.');
  });

  const openIncident = () => {
    const candidate = issueInput.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(candidate)) {
      setError('Enter a valid Jira issue key, for example FPD-4.');
      return;
    }
    setError('');
    setAnalysis(null);
    setSelectedIssueKey(candidate);
    setActiveView('incident');
  };

  const pageTitle = useMemo(
    () => activeView === 'incident' ? `Incident / ${issueKey || 'Select issue'}` : 'Command centre',
    [activeView, issueKey]
  );

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand"><div className="brand-mark"><Icon name="leaf" size={23} /></div><div><strong>fieldsignal<span> .ai</span></strong><small>OPERATIONAL MEMORY</small></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <button type="button" className={`nav-item ${activeView === 'command' ? 'active' : ''}`} onClick={() => setActiveView('command')} aria-current={activeView === 'command' ? 'page' : undefined}>
          <Icon name="layers" /><span>Command centre</span>
        </button>
        <button type="button" className={`nav-item ${activeView === 'incident' ? 'active' : ''}`} onClick={() => {
          const contextualKey = hostContext?.extension?.issue?.key
            || hostContext?.platformContext?.issueKey || '';
          setSelectedIssueKey(contextualKey);
          setIssueInput(contextualKey);
          setAnalysis(null);
          setError('');
          setNotice('');
          setActiveView('incident');
        }} aria-current={activeView === 'incident' ? 'page' : undefined}>
          <Icon name="activity" /><span>Incident intelligence</span>
        </button>
        <div className="sidebar-spacer" />
        <div className="sidebar-status"><span className="status-light" /><div><strong>Forge runtime</strong><small>Connected to Jira Cloud</small></div></div>
        <div className="sidebar-footer">Built for operations that learn.</div>
      </aside>

      <div className="app-main">
        <header className="topbar"><div className="breadcrumb">FieldSignal <span>/</span> {pageTitle}</div><div className="topbar-right"><span className="environment-pill">{hostContext?.environmentType || "JIRA CLOUD"}</span><div className="user-avatar">FS</div></div></header>
        <div className="content-area">
          {error && <div className="toast error"><Icon name="alert" size={16} />{error}<button onClick={() => setError('')}>×</button></div>}
          {notice && <div className="toast success"><Icon name="check" size={16} />{notice}<button onClick={() => setNotice('')}>×</button></div>}
          {loading && <div className="loading-line"><span className="spinner dark" /> Syncing with Jira and FieldSignal memory…</div>}
          {!hostContext ? <div className="loading-screen"><span className="spinner dark" /><p>Connecting to Jira workspace…</p></div> : activeView === 'incident' ? (
            issueKey ? (
              <IncidentView issueKey={issueKey} siteUrl={siteUrl} analysis={analysis} setAnalysis={setAnalysis} analyze={analyze} approve={approve} record={record} loading={loading} outcome={outcome} setOutcome={setOutcome} outcomeNotes={outcomeNotes} setOutcomeNotes={setOutcomeNotes} />
            ) : (
              <IssuePicker value={issueInput} setValue={setIssueInput} openIssue={openIncident} loading={loading} />
            )
          ) : (
            <Dashboard dashboard={dashboard} projectKey={projectKey} setProjectKey={setProjectKey} seed={seed} loading={loading} seedResult={seedResult} />
          )}
        </div>
      </div>
    </div>
  );
}
