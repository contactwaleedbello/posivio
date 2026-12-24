# Launch checklist

What is left before people are sent to Posivio, in order. Tick each line as you go.

## 1. Try the install steps

The install page tells people how to add Posivio to each assistant. Nobody has followed these steps on a real account. Do this before launch, because a wrong step here loses the visitor.

For each assistant, follow the steps on the install page exactly as written. Then ask: **"Find leadership fellowships and tell me when they close."**

It works if:

- the assistant connects without asking for a name, password or payment
- the answer names real listings, such as the Rhodes Scholarship (1 August 2027)
- the answer says when a listing has no closing date, and does not guess one

| Assistant | What to check | Result | Steps that did not match the screen |
|---|---|---|---|
| ChatGPT | Which plans allow it today, and the name of the settings section | | |
| Gemini | That Connected Apps accepts the link | | |
| Cursor | That it asks you to sign in after the restart | | |
| Claude (web or desktop app) | That the connector shows 3 tools | | |
| Claude Code | That `/mcp` signs in | | |
| Claude Desktop extension | That it installs and shows 6 tools. Use the new file from step 3 | | |

## 2. Put the new version online

One deploy updates the website, the connector and the listings. The steps are in [`install.md`](install.md), under "Deploy". Merge [pull request 10](https://github.com/contactwaleedbello/posivio/pull/10) first: it puts the website on the server and adds those steps.

The live listings were compared with this repository on 24 December 2026. The live server holds the same 223 listings, and the repository has the newer facts, so a deploy loses nothing that the connector shows. If anyone changes the live file after that day, compare again.

## 3. Publish a new Claude Desktop extension

The published file (v0.1.1) still has the old listings: 15 old deadlines and 3 amounts that say "Up to $0". Raise the version number in `manifest.json` and `server/package.json`, then build the file and add it to a new release:

```bash
cd server && npm run package
```

## 4. Check the live site

Open the homepage, search for "education", open one listing and copy the link. To run the whole browser test against the live site, see [`install.md`](install.md).
