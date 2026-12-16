## What this PR does

<!-- e.g. "Adds 2 new opportunities", "Fixes the deadline on X", "Adds a new collector source" -->

## Checklist

- [ ] I only edited `data/opportunities.json` (or the specific code files this PR targets)
- [ ] The JSON is valid — ran `node -e "JSON.parse(require('fs').readFileSync('data/opportunities.json'))"`
- [ ] Each entry has a unique lowercase `id`, plus `title`, `type`, `scope`, `application_link`, and `source`
- [ ] `deadline` is `YYYY-MM-DD` or `null`, and I verified it on the official portal
- [ ] I verified the eligibility and application link are correct

## Screenshots / source (optional)

<!-- Link to the official announcement or portal if useful -->
