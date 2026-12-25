# Launch checklist

What is left before people are sent to Posivio, in order. Tick each line as you go.

## 1. Put the new version online

**Done on 25 December 2026.** The full browser test passed on the live site, and all 223 listings matched this repository.

Each later change needs a new deploy. One deploy updates the website, the connector and the listings. The next one also needs a disk and a password, once, for the numbers page. The steps are in [`install.md`](install.md), under "Deploy". If anyone has changed the live listings file, compare it with this repository first.

## 2. Try the install steps

On the homepage, each logo opens a window that says how to add Posivio to that assistant. Nobody has followed these steps on a real account. Do this before launch, because a wrong step here loses the visitor.

For each assistant, click its logo and do exactly what the window says. Then ask: **"Find leadership fellowships and tell me when they close."**

It works if:

- the assistant connects without asking for a name, password or payment
- the answer names real listings, such as the Rhodes Scholarship (1 August 2027)
- the answer says when a listing has no closing date, and does not guess one

| Assistant | What to check | Result | Steps that did not match the screen |
|---|---|---|---|
| ChatGPT | That the button opens the Plugins page, that + shows "Add custom MCP server", and which plans allow it | | |
| Gemini | That Settings has Connected Apps, and that it accepts the link | | |
| Cursor | That the button opens Cursor with the link filled in | | |
| Claude | That the button opens Claude with the link filled in, and that the connector shows 4 tools | On 25 December 2026, a Claude Code session answered through the owner's Claude account. Still to try: a normal chat, and adding it for the first time | |
| Claude Code | That `/mcp` signs in | | |
| Claude Desktop extension | That it installs and shows 7 tools. Use the new file from step 3 | | |

## 3. Publish a new Claude Desktop extension

The published file (v0.1.1) still has the old listings: 15 old deadlines and 3 amounts that say "Up to $0". Raise the version number in `manifest.json` and `server/package.json`, then build the file and add it to a new release:

```bash
cd server && npm run package
```

## 4. Tell people

Do this after ChatGPT, Gemini and Claude have all worked, because the homepage names all three.
