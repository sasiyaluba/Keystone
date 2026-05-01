import type { ConversationTurn } from "../types"

type DisplayPanelProps = {
  space: string
  activeThreadId: string | null
  turns: ConversationTurn[]
}

export function DisplayPanel({ space, activeThreadId, turns }: DisplayPanelProps) {
  const latestTurn = turns.at(-1)

  return (
    <section className="display-panel" aria-label="Keystone display">
      <header className="display-hero">
        <p className="eyebrow">Keystone</p>
        <h1>学习工作台</h1>
      </header>

      <dl className="signal-grid">
        <div>
          <dt>Space</dt>
          <dd>{space}</dd>
        </div>
        <div>
          <dt>Thread</dt>
          <dd>{activeThreadId ?? "等待第一个问题"}</dd>
        </div>
      </dl>

      <section className="display-section" aria-label="Recent turn">
        <div className="section-title">
          <h2>最近对话</h2>
          <span>{turns.length} turns</span>
        </div>

        {latestTurn ? (
          <article className="turn-card">
            <p className="turn-question">{latestTurn.question}</p>
            <p className="turn-answer">{latestTurn.answer}</p>
          </article>
        ) : (
          <div className="quiet-box">等待第一个问题</div>
        )}
      </section>

      <section className="display-section" aria-label="Candidate card">
        <div className="section-title">
          <h2>候选卡片</h2>
          <span>session</span>
        </div>
        <div className="candidate-strip">
          <strong>{activeThreadId ? "Understanding" : "No candidate"}</strong>
          <p>{activeThreadId ? "当前线程已有可沉淀的学习线索。" : "对话开始后会在这里展示候选线索。"}</p>
        </div>
      </section>
    </section>
  )
}
