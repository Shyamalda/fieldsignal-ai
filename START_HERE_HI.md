# FieldSignal AI — START HERE (Hindi / Hinglish)

Yeh Codegeist 2026 ke liye ek AI-assisted Forge project starter hai. Iska core concept **Intervention Outcome Ledger** hai: Jira field incident ko us asset ke past incidents, actions aur operator-reported outcomes se compare karna, repeat-failure signal dikhana, aur human approval ke baad observed outcome ko future use ke liye save karna.

## 1. Mac par kya chahiye

- Node.js 22 ya 24 (`node --version` se check karo).
- npm.
- Atlassian account.
- Jira Cloud site jahan tum apps install kar sako aur Task issues create kar sako.
- Internet connection.

Agar Jira Cloud dev site nahi hai, toh Atlassian ka free developer site create karo: https://developer.atlassian.com/cloud/ .

## 2. One-command setup

1. ZIP extract karo.
2. Terminal open karke `fieldsignal-ai` folder mein jao.
3. Run karo:

```bash
./setup-and-deploy.sh
```

Script ye kaam karegi:

1. Root project dependencies install.
2. React/Vite Custom UI dependencies install.
3. UI bundle build.
4. Unit tests run.
5. Forge CLI install.
6. Atlassian login prompt.
7. Forge app ko register (sirf pehli baar).
8. Forge lint aur development deploy.
9. Jira site hostname poochkar app install.

Jab site hostname pooche, apni site ka hostname do, example `your-site.atlassian.net`.

**Important:** `forge register` ko dobara manually mat chalana. Script manifest mein app ID check karti hai. Atlassian password/API token kisi chat mein share mat karna. Login browser/terminal prompt par khud complete karna.

## 3. Jira mein demo kaise chalana hai

1. Jira reload karo.
2. Apps → FieldSignal AI kholo.
3. Apne Jira project ka key enter karo, jaise `FARM`.
4. `Create demo story` click karo.
5. App three historical incidents aur one current incident create karega. Ye **synthetic demo data** hai, real field observation nahi.
6. Current incident open karo.
7. Jira issue panel mein `FieldSignal Intelligence` kholo.
8. `Analyze incident` click karo.
9. Similar incidents, recurrence signal aur recommended next check inspect karo.
10. Proposed action ko human approval ke roop mein Jira mein log karo.
11. Observed outcome aur evidence notes record karo.

The demo seeder uses Jira issue type `Task`. Agar tumhare project mein Task create permission nahi hai, toh pehle aisa Jira project use karo jahan Task create hota ho.

## 4. Rovo Agent aur MCP

- Rovo mein `FieldSignal Steward` search karo aur analysis action test karo.
- Manifest mein `rovo:mcp` module do reusable actions expose karta hai.
- External MCP client access by default enabled nahi hota. Site/org admin ko Atlassian Administration mein app tools enable karne honge.
- Tenant mein test hone se pehle Rovo/MCP working hone ka claim mat karna.

## 5. Project kya karta hai?

- Context labels/description se crop, stage, zone, asset aur symptom extract karta hai.
- Past incidents ko explainable weighted similarity score se rank karta hai.
- Same asset par unchanged/worsened outcomes hone par repeat-failure signal show karta hai.
- Generic repair prescribe karne ke bajay evidence/measurement-based next check suggest karta hai.
- Human approval ko Jira comment aur Forge KVS mein store karta hai.
- Operator-reported result (`improved`, `unchanged`, `worsened`) ko future incident comparison ke liye save karta hai.

## 6. Tech stack

- Atlassian Forge + Jira Cloud REST API
- React + Vite + Forge Custom UI + `@forge/bridge`
- Forge Resolver (`@forge/resolver`)
- Forge Key-Value Store (`@forge/kvs`)
- Rovo Agent + Forge Actions + Rovo MCP
- JavaScript / Node.js 24 Forge runtime
- Node.js built-in test runner

Current build does not call Gemini, does not read real IoT sensors, does not search all Jira issues semantically, and does not perform agronomy/engineering diagnosis. Do not claim these as implemented.

## 7. Local tests

```bash
npm test
```

After dependencies are installed, build the Custom UI with:

```bash
npm --prefix static/field-ui install
npm run build:ui
```

Then use `./setup-and-deploy.sh` to validate Forge lint, deployment and installation in your own Atlassian tenant.

## 8. Codegeist ownership/original-work caution

The project rules require an entrant-owned original submission and state conditions for outside technical assistance. This package is AI-assisted starter code, not a promise that an untouched generated project automatically satisfies those requirements. Before submitting, you must understand the design/code, add your own creative product decisions and domain contribution, test the implementation, and ask the organizers for clarification if you are unsure how AI assistance is treated. Do not claim authorship or functionality inaccurately.

## 9. Submission finish line

Codegeist requires a functioning Forge app, installation link, clear setup instructions, and a public YouTube demo video shorter than five minutes. The demo must show the app actually working. Do not submit until every item in `submission/VALIDATION_CHECKLIST.md` is checked.
