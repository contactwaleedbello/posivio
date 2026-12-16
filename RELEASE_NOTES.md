# Posivio v0.1.1

`refresh_data` now downloads the public Posivio dataset by default and preserves opportunities saved locally with `save_opportunity`. On matching IDs, the local save wins. Invalid remote data leaves the existing file intact.

- Undated opportunities show **Unknown** unless explicitly marked rolling.
- RSS article links are labeled as source listings. Open-only searches exclude past recorded deadlines.
- The bundle includes 223 listings. Verify eligibility and deadlines with the funder.

Download **posivio.mcpb** from the release assets for Claude Desktop. See the [installation guide](https://github.com/contactwaleedbello/posivio/blob/v0.1.1/docs/install.md). In-app installation in Claude Desktop has not yet been verified. If upgrading from v0.1.0, back up your local dataset before replacing the extension.
