import CopyButton from "../../components/CopyButton";
import { HOSTED_MCP_URL, RELEASES_URL, REPO_URL } from "../../lib/data";

export const metadata = {
  title: "Install & connect",
  description: "Connect Posivio to Claude, ChatGPT, Gemini, Claude Code, Cursor and other MCP clients.",
};

export default function InstallPage() {
  return (
    <div className="install">
      <h1>Connect Posivio to your AI</h1>
      <p className="lead">
        One open-source MCP server, several ways to use it. Pick the hosted connector for zero setup, or run
        it locally for the full toolset (including saving opportunities and calendar files).
      </p>

      <section className="step-card">
        <h2>
          Hosted connector <span className="tag">Recommended</span>
        </h2>
        <p className="sub">
          Read-only endpoint with OAuth 2.1 (auto-approving — no login). Exposes search, details and
          application tips. Works from any HTTPS-capable MCP client.
        </p>
        <div className="endpoint-box">
          <code>{HOSTED_MCP_URL}</code>
          <CopyButton text={HOSTED_MCP_URL} label="Copy URL" />
        </div>
        <ul>
          <li>3 read-only tools: search, opportunity details, application tips.</li>
          <li>OAuth with Dynamic Client Registration; PKCE enforced; tokens refresh automatically.</li>
          <li>Locally saved entries and write tools are never exposed remotely.</li>
        </ul>
      </section>

      <section className="step-card">
        <h2>Claude (web &amp; desktop app)</h2>
        <p className="sub">Add Posivio as a custom connector.</p>
        <ol>
          <li>
            Open <strong>Settings → Connectors</strong> and choose <strong>Add custom connector</strong>.
          </li>
          <li>
            Name it <strong>Posivio</strong> and paste the URL{" "}
            <code>{HOSTED_MCP_URL}</code>.
          </li>
          <li>
            For authentication choose <strong>OAuth</strong> — leave Client ID and Client Secret blank;
            Claude registers itself automatically and authorization completes without a login screen.
          </li>
          <li>
            Save, then ask in a chat: <em>“Find education grants for a non-profit.”</em>
          </li>
        </ol>
      </section>

      <section className="step-card">
        <h2>
          Claude Desktop <span className="tag tag-muted">Local · 6 tools</span>
        </h2>
        <p className="sub">
          The desktop extension runs locally on the bundled dataset and adds saving, calendar files and data
          refresh on top of search.
        </p>
        <ol>
          <li>
            Download the latest <code>posivio.mcpb</code> from{" "}
            <a href={RELEASES_URL} target="_blank" rel="noreferrer noopener">
              GitHub Releases
            </a>
            .
          </li>
          <li>
            Double-click the file, or open <strong>Settings → Extensions → Install from file</strong>.
          </li>
          <li>
            Ask: <em>“Remind me to apply to the Rhodes Scholarship.”</em>
          </li>
        </ol>
      </section>

      <section className="step-card">
        <h2>Claude Code, Cursor &amp; other stdio clients</h2>
        <p className="sub">Run the server locally from source — all six tools, no hosting required.</p>
        <pre>
          <code>{`git clone ${REPO_URL}.git
cd posivio/server
npm install
npm run build
claude mcp add posivio -- node "$PWD/build/index.js"`}</code>
        </pre>
        <p className="sub" style={{ marginTop: 14 }}>
          For Cursor or VS Code, add a stdio server to your MCP config:
        </p>
        <pre>
          <code>{`{
  "mcpServers": {
    "posivio": {
      "command": "node",
      "args": ["/absolute/path/to/posivio/server/build/index.js"]
    }
  }
}`}</code>
        </pre>
      </section>

      <section className="step-card">
        <h2>ChatGPT &amp; Gemini</h2>
        <p className="sub">Use the same hosted connector URL where custom MCP apps are available.</p>
        <ul>
          <li>
            <strong>ChatGPT:</strong> custom MCP connectors require a Business or Enterprise workspace (Pro
            has read-only support). Add a custom connector pointing at <code>{HOSTED_MCP_URL}</code>.
          </li>
          <li>
            <strong>Gemini:</strong> Connected Apps are available to eligible personal Google accounts (US,
            18+, English). Connect using the same hosted URL.
          </li>
        </ul>
      </section>

      <section className="step-card">
        <h2>Run the hosted transport yourself</h2>
        <p className="sub">
          The repo ships a <code>Dockerfile</code>, <code>fly.toml</code> and <code>render.yaml</code>. Set{" "}
          <code>PUBLIC_URL</code> to your deployed HTTPS URL and deploy.
        </p>
        <pre>
          <code>{`cd server
npm install
npm run build
npm run start:http        # http://127.0.0.1:3000/mcp

# environment variables
# HOST=127.0.0.1   PORT=3000   PUBLIC_URL=https://your-app.example.com
# OPPORTUNITIES_DATA_PATH=/path/to/opportunities.json`}</code>
        </pre>
        <p className="notice">
          Source code and contribution guide:{" "}
          <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
            github.com/contactwaleedbello/posivio
          </a>
          . Free and open source under the MIT license.
        </p>
      </section>
    </div>
  );
}
