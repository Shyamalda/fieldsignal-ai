# FieldSignal AI — Project Explanation (Hinglish)

## 1. Project kya karta hai?

FieldSignal AI agricultural operations teams ke liye Jira-based **intervention outcome ledger** hai. Jab kisi farm/field asset par issue aata hai, toh team ko sirf ticket summary nahi chahiye. Unhe jaana hota hai:

- Kya isi asset par pehle bhi aisa incident hua tha?
- Pichhli baar kya action liya gaya tha?
- Kya action se improvement aaya, koi change nahi hua, ya situation worse hui?
- Kya hum temporary fix ko baar-baar repeat kar rahe hain?
- Agla safe verification step kya hona chahiye?

FieldSignal current Jira issue ko historical incidents ke saath compare karta hai, similar cases dikhata hai, repeated ineffective interventions ka signal deta hai, human approval ke baad action ko Jira mein log karta hai aur baad ka observed result save karta hai.

## 2. Isme uniqueness kahan hai?

Generic AI ticket summarizer sirf issue ko short karta hai. FieldSignal ka main differentiator **closed-loop operational memory** hai:

`Incident → Context → Similar history → Prior intervention → Observed outcome → Human-approved next action → New outcome memory`

Agar same pump/asset par similar incident repeat hota hai aur previous fix ka outcome `unchanged` ya `worsened` tha, toh system repeat-failure signal deta hai. Woh bina proof ke ek aur generic fix suggest nahi karta; woh upstream inspection aur measurable before/after readings recommend karta hai.

Similarity deterministic aur explainable hai. Asset (28), symptom (26), crop (18), growth stage (10), zone (8), summary/description text overlap (10) ke weights use hote hain. Yeh probability nahi hai; sirf historical record ranking hai.

## 3. Tech stack aur role

- **Atlassian Forge:** App ko Jira ke andar install/run karne ke liye.
- **Jira Cloud REST API:** Current issue read karne, demo tasks create karne aur approval/outcome comments add karne ke liye.
- **Forge Custom UI + React + Vite:** Jira global page aur issue panel ka responsive dashboard banane ke liye. `@forge/bridge` se frontend secure resolver functions invoke karta hai.
- **Forge Resolver:** Frontend se backend functions call karne ke liye.
- **Forge Bridge:** Custom UI se Jira host context read karne aur resolver functions invoke karne ke liye.
- **Forge KVS:** Historical event, context, approval aur outcome records persist karne ke liye.
- **Rovo Agent:** FieldSignal Steward conversational interface; reusable tools are also exposed through `rovo:mcp`.
- **Rovo actions:** Incident analysis aur operator-reported outcome recording ko reusable agent tools banane ke liye.
- **Rovo MCP module:** Inhi actions ko custom Rovo agents aur admin-enabled external MCP clients ke liye expose karne ke liye.
- **JavaScript / Node.js 24:** Backend runtime aur deterministic matching engine.

Manifest mein `app.rovo` discovery metadata bhi included hai, jo Jan 5, 2027 se `rovo:mcp` use karne wale apps ke liye required hoga. External MCP client access ko site/org admin ko separately enable karna hoga.

Current version mein Gemini API call nahi hai. Rovo Agent ke through conversational layer milti hai aur core matching engine transparent JavaScript logic se kaam karta hai. Isse external API key ya external hosting ki dependency nahi hoti.

## 4. App ke parts

### A. Jira Global Page

Jira ke `Apps → FieldSignal AI` mein dikhega. Isme project key dekar four-issue demo scenario create hota hai: three historical incidents + one current incident. Is page par observed outcome ledger metrics bhi dikhte hain.

### B. Jira Issue Panel

Har Jira issue ke saath `FieldSignal Intelligence` panel aata hai. Wahan analysis run hota hai, similar cases aur outcomes dikhte hain, next-check recommendation milti hai, aur user approval/outcome record kar sakta hai.

### C. Rovo Agent — FieldSignal Steward

Agent incident analyze karne aur user-provided outcome record karne ke liye Forge actions use karta hai. Agent ko safe boundaries di gayi hain: woh physical equipment operate nahi karta aur agronomic diagnosis pretend nahi karta.

### D. Outcome Ledger

Forge KVS mein records persist hote hain:
- `history:<ISSUE-KEY>:<EVENT-ID>` — append-only operator-reported outcome events; ek issue ke multiple observations preserve hote hain
- `context:<ISSUE-KEY>` — issue context
- `approved:<ISSUE-KEY>` — latest human-approved intervention
- `demo:<PROJECT-KEY>` — demo seeder status

## 5. Setup aur deploy kaise karna hai?

Mac par Node.js 22 ya 24 install hona chahiye. Project folder ke andar Terminal se `./setup-and-deploy.sh` run karo. Script dependencies install karegi, React UI build karegi, tests run karegi, Forge CLI install/login karwayegi, app ko ek baar register karegi, lint/deploy karegi aur tumse Jira site hostname legi. Atlassian login, scope consent aur site selection tumhare account se hi complete honge. `forge register` dobara mat chalana agar manifest mein app ID aa gaya hai. Password/API token chat mein share mat karna.

## 6. Demo kaise dena hai?

1. Jira mein `Apps → FieldSignal AI` kholo.
2. Apne Jira project ka key enter karo, jaise `FARM`.
3. `Create demo scenario in Jira` click karo.
4. App three synthetic historical tasks aur ek current incident banayega.
5. Current incident open karo.
6. `FieldSignal Intelligence` panel kholo aur `Analyze this incident` click karo.
7. Similarity, repeat-failure signal, prior outcomes aur recommendation explain karo.
8. `Approve & log this proposed action` click karo; Jira comment show karo.
9. Outcome `Improved`, `Unchanged`, ya `Worsened` choose karo; actual demo observation note daalo; record karo.
10. Jira comment aur dashboard ledger count dikhao.

Demo issues fictional hain. Video aur presentation mein explicitly synthetic/demo data bolo. Inhe real farm data ya real field outcomes mat batana.

## 7. Code walkthrough

- `src/domain/engine.js`: ADF text extraction, labels se context, weighted similarity, repeat-failure detection aur recommendation generation.
- `src/index.js`: Jira read/create/comment operations, KVS save/read, resolver methods, Rovo action handlers.
- `static/field-ui/src/App.jsx`: React Custom UI command centre aur per-issue intelligence screens.
- `static/field-ui/src/styles.css`: Responsive dashboard styling.
- `static/field-ui/vite.config.js`: Production UI bundle build configuration.
- `manifest.yml`: Jira modules, Rovo Agent, actions, functions, app permissions.
- `test/engine.test.js`: Four unit tests for parsing, context extraction, similarity ordering and repeat-failure signal.

Ledger query current MVP mein maximum 100 records read karti hai; ye production-scale infinite history ka claim nahi hai.

## 8. Important limitations (judge/interview ke saamne sach bolna)

- Demo seeder synthetic records create karta hai; woh production field history nahi hai.
- Current release Forge KVS ke FieldSignal ledger ko compare karta hai; poore Jira instance ke har issue ka semantic index nahi banata.
- Confluence playbook search, Teamwork Graph, IoT sensor integration, photo analysis aur MCP tools abhi implemented nahi hain.
- Rovo availability tenant plan/enablement par depend karti hai; Rovo bonus claim karne se pehle actual agent ko test karna hoga.
- Recommendation operations triage support hai, engineer/agronomist ka replacement nahi.

## 9. Resume mein kaise likhen? (Deployment ke baad hi)

**FieldSignal AI — Forge-based Agricultural Operations Intelligence App**
- Built a Jira Forge app that links field-incident context with a persistent intervention outcome ledger.
- Implemented explainable weighted similarity across crop, growth stage, zone, asset and symptom metadata to surface recurring incidents and previously ineffective interventions.
- Added a human-in-the-loop approval and outcome-verification workflow with Forge KVS persistence and Jira audit comments; exposed incident-analysis and outcome-recording actions through a Rovo Agent.

Resume par “deployed”, “Rovo-integrated” ya “working Forge app” tabhi likhna jab tumhare Jira tenant mein successfully test ho chuka ho.
