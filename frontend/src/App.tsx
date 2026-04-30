export default function App() {
  return (
    <main className="app-shell">
      <section className="display-panel" aria-label="Keystone display panel">
        <div className="panel-kicker">Keystone</div>
        <h1>Frontend workspace</h1>
        <p>
          A focused surface for reviewing generated output, workspace context,
          and system activity.
        </p>
      </section>

      <section className="chat-panel" aria-label="Keystone chat panel">
        <header className="chat-header">
          <span>Assistant</span>
          <span className="status-pill">Ready</span>
        </header>
        <div className="message-stack">
          <article className="message-card">
            <p>Start a Keystone session from here.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
