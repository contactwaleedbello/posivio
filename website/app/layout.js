import "./globals.css";

export const metadata = {
  title: {
    default: "Posivio — funding opportunities inside your AI assistant",
    template: "%s · Posivio",
  },
  description:
    "An open-source MCP server that brings fellowships, grants, seminars and events to non-profits directly inside Claude, ChatGPT, Gemini and other AI assistants.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <a href="/" className="brand" aria-label="Posivio home">
              <span className="brand-mark" aria-hidden="true">◆</span>
              Posivio
            </a>
            <nav className="nav" aria-label="Main">
              <a href="/">Browse</a>
              <a href="/install/">Install</a>
              <a href="https://github.com/contactwaleedbello/posivio" rel="noreferrer">
                GitHub
              </a>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <p>
              Posivio is free and open source (MIT). Deadlines and eligibility change — always verify on the
              official application portal before applying.
            </p>
            <p className="footer-links">
              <a href="/install/">Install</a>
              <span aria-hidden="true">·</span>
              <a href="https://github.com/contactwaleedbello/posivio" rel="noreferrer">
                Source
              </a>
              <span aria-hidden="true">·</span>
              <a href="https://github.com/contactwaleedbello/posivio/blob/main/CONTRIBUTING.md" rel="noreferrer">
                Add an opportunity
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
