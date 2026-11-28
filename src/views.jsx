import * as React from 'react'
import { createPortal } from 'react-dom'
import { Markdown, MathPart, InlineText, Icon, Spin, Dialog, useEscape } from './ui.jsx'
import { CSS } from './styles.js'
import { MODE_META, useStudio, cardMarkdown, normalizeQuote } from './studio.jsx'
import { SAMPLE_PASSAGE, EVIDENCE_EXAMPLE } from './sample.js'

/* ------------------------------------------------------------------ launcher */

const openState = new Map()
const openListeners = new Set()

function publishOpen(sessionId, value) {
  if (sessionId === undefined) return
  openState.set(sessionId, value === true)
  openListeners.forEach(listener => listener())
}

function useOpen(sessionId) {
  const [open, setOpen] = React.useState(() => openState.get(sessionId) === true)
  React.useEffect(() => {
    setOpen(openState.get(sessionId) === true)
    const listener = () => setOpen(openState.get(sessionId) === true)
    openListeners.add(listener)
    return () => openListeners.delete(listener)
  }, [sessionId])
  return open
}

/* ------------------------------------------------------------- small pieces */

function NoticeBar({ studio }) {
  const { notice, busy, actions, setNotice } = studio
  if (notice === null && busy === null) return null
  return (
    <div style={{ padding: '0 14px', marginTop: 10 }}>
      {notice !== null && notice !== undefined ? (
        <div className={`pst-notice pst-notice-${notice.kind === 'warn' ? 'info' : notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
          <Icon name={notice.kind === 'error' ? 'shield' : notice.kind === 'success' ? 'check' : 'spark'} size={14} />
          <div className="pst-notice-body">{notice.text}</div>
          {busy !== null ? (
            <button type="button" className="pst-btn pst-btn-sm" onClick={actions.cancel}>取消 / Cancel</button>
          ) : (
            <button type="button" className="pst-btn pst-btn-ghost pst-btn-icon" onClick={() => setNotice(null)} aria-label="关闭提示 / Dismiss">
              <Icon name="close" size={12} />
            </button>
          )}
        </div>
      ) : null}
      {busy !== null && notice === null ? (
        <div className="pst-notice pst-notice-info" role="status">
          <Spin />
          <div className="pst-notice-body">{busy.label}</div>
          <button type="button" className="pst-btn pst-btn-sm" onClick={actions.cancel}>取消 / Cancel</button>
        </div>
      ) : null}
    </div>
  )
}

function SectionCard({ label, en, right, open, onToggle, children, className = '' }) {
  return (
    <section className={`pst-card ${open ? 'is-open' : ''} ${className}`.trim()}>
      <div className="pst-card-head">
        <button
          type="button"
          className="pst-card-label pst-focusable"
          onClick={onToggle}
          aria-expanded={open}
          style={{ background: 'transparent', border: 0, cursor: 'pointer', padding: 0, color: 'inherit' }}
        >
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={13} />
          <span>{label}</span>
          <small>{en}</small>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{right}</div>
      </div>
      {open ? <div className="pst-card-body">{children}</div> : null}
    </section>
  )
}

const STATUS_DOT = ({ state }) => <span className={`pst-dot ${state}`} aria-hidden="true" />

/* --------------------------------------------------------------- paper panel */

function PaperPanel({ studio }) {
  const { paper, anchor, busy, paperOpen, setPaperOpen, paperEditing, setPaperEditing, actions } = studio
  const fileRef = React.useRef(null)
  const [pasteMode, setPasteMode] = React.useState(false)
  const [pasteTitle, setPasteTitle] = React.useState('')
  const [pasteText, setPasteText] = React.useState('')
  const [editing, setEditing] = React.useState(false)
  const [showFullText, setShowFullText] = React.useState(false)
  const [editTitle, setEditTitle] = React.useState('')
  const [editText, setEditText] = React.useState('')
  const busyPdf = busy?.kind === 'pdf'
  const busyAnchor = busy?.kind === 'anchor'
  const chars = paper?.text.length ?? 0
  const words = paper ? (paper.text.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length : 0
  const stale = paper?.anchorStale === true
  const truncatedRead = chars > 90000

  React.useEffect(() => {
    if (!paperEditing) return
    setPasteMode(true)
    setEditing(false)
    setPaperOpen(true)
    setPaperEditing(false)
  }, [paperEditing, setPaperEditing, setPaperOpen])

  const openPaste = () => {
    setPasteMode(true)
    setEditing(false)
    setPasteTitle('')
    setPasteText('')
    setPaperOpen(true)
  }

  const submitPaste = async () => {
    if (pasteText.trim().length === 0) return
    if (!(await actions.confirmReplace('粘贴的全文'))) return
    actions.loadPaper({ title: pasteTitle.trim(), text: pasteText, source: 'paste' })
    setPasteMode(false)
    setPasteText('')
    setPasteTitle('')
  }

  const startEditing = () => {
    if (paper === null) return
    setEditing(true)
    setPasteMode(false)
    setEditTitle(paper.title)
    setEditText(paper.text)
    setPaperOpen(true)
  }

  const submitEdit = () => {
    actions.updatePaperText(editText, editTitle.trim())
    setEditing(false)
  }

  return (
    <SectionCard
      label="全文上下文"
      en="Global paper context"
      open={paperOpen}
      onToggle={() => setPaperOpen(!paperOpen)}
      right={(
        <span className="pst-stat">
          <STATUS_DOT state={paper === null ? '' : anchor ? (stale ? 'warn' : 'ok') : 'warn'} />
          {paper === null ? '未载入' : anchor ? (stale ? '档案待更新' : '档案已锁定') : '待生成档案'}
        </span>
      )}
    >
      <div className="pst-paper-actions">
        <button type="button" className="pst-btn" onClick={() => fileRef.current?.click()} disabled={busyPdf}>
          {busyPdf ? <Spin /> : <Icon name="upload" size={14} />}
          {busyPdf ? '提取中…' : '上传 PDF'}
        </button>
        <button type="button" className="pst-btn" onClick={openPaste}>
          <Icon name="file" size={14} />
          粘贴全文
        </button>
        <button type="button" className="pst-btn" onClick={actions.loadSample} disabled={busy !== null}>
          <Icon name="spark" size={14} />
          载入示例论文
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void actions.importPdf(file)
          }}
        />
      </div>

      {paper === null && !pasteMode ? (
        <div className="pst-anchor-empty">
          <strong>先给局部提问一个“全文背景”</strong>
          <p>
            上传论文 PDF（自动提取文本）或直接粘贴全文 / Markdown。载入后会自动通读全文，生成并锁定
            <b> 全文核心档案（Full-Paper Anchor）</b>：核心问题、方法主线、关键前置设定。之后每个局部提问都会自动携带它。
          </p>
        </div>
      ) : null}

      {paper !== null && !editing ? (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{paper.title}</strong>
            <span className="pst-hint">{paper.source === 'pdf' ? 'PDF 提取' : paper.source === 'sample' ? '示例论文' : '粘贴文本'}</span>
          </div>
          <div className="pst-stat-row">
            <span className="pst-stat"><b>{chars.toLocaleString()}</b> 字符</span>
            <span className="pst-stat">约 <b>{words.toLocaleString()}</b> 词</span>
            {paper.pages > 0 ? <span className="pst-stat"><b>{paper.pages}</b> 页</span> : null}
            <span className="pst-stat">{anchor ? (stale ? '核心档案基于旧全文，正在重建' : `档案更新于 ${new Date(paper.anchorAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`) : '核心档案未生成'}</span>
            {truncatedRead ? <span className="pst-stat" title="模型单次最多读取约 90,000 字符，超出部分按首尾窗口截断">长文：按 90,000 字符首尾窗口读取</span> : null}
          </div>
          <div className="pst-paper-actions">
            <button type="button" className="pst-btn pst-btn-sm" onClick={startEditing} disabled={busy !== null} title="修改当前论文全文，并重建核心档案">编辑全文</button>
            <button type="button" className="pst-btn pst-btn-sm" onClick={() => void actions.buildAnchor(paper, { force: true })} disabled={busy !== null}>
              {busyAnchor ? <Spin size={11} /> : <Icon name="refresh" size={12} />}
              {anchor ? '更新核心档案' : '提取全文核心档案'}
            </button>
            <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost" onClick={() => setShowFullText(!showFullText)} aria-expanded={showFullText}>
              {showFullText ? '收起全文文本' : '查看全文文本'}
            </button>
          </div>
          {showFullText ? (
            <textarea
              className="pst-textarea is-code"
              readOnly
              value={paper.text}
              style={{ maxHeight: 220, minHeight: 150 }}
              aria-label="论文全文本（只读） / Full paper text (read only)"
            />
          ) : null}
        </>
      ) : null}

      {editing ? (
        <div className="pst-form-panel">
          <label className="pst-field"><span>论文标题 / Title</span>
            <input className="pst-input" value={editTitle} onChange={event => setEditTitle(event.target.value)} />
          </label>
          <label className="pst-field"><span>全文 / Full text</span>
            <textarea className="pst-textarea is-code" rows={8} value={editText} onChange={event => setEditText(event.target.value)} />
          </label>
          <div className="pst-card-foot">
            <button type="button" className="pst-btn pst-btn-primary" onClick={submitEdit} disabled={busy !== null || editText.trim().length === 0}>
              保存并重新生成档案
            </button>
            <button type="button" className="pst-btn pst-btn-ghost" onClick={() => setEditing(false)}>取消</button>
            <span className="pst-hint">{editText.length.toLocaleString()} 字符</span>
          </div>
        </div>
      ) : null}

      {pasteMode ? (
        <div className="pst-form-panel">
          <label className="pst-field"><span>论文标题（可选，留空自动取首行）/ Title</span>
            <input className="pst-input" value={pasteTitle} onChange={event => setPasteTitle(event.target.value)} placeholder="例如 Attention Is All You Need" />
          </label>
          <label className="pst-field"><span>整篇论文全文或 Markdown / Full text</span>
            <textarea
              className="pst-textarea is-code"
              rows={8}
              value={pasteText}
              onChange={event => setPasteText(event.target.value)}
              placeholder="把论文的 Abstract、Introduction、Method、Experiments… 全文粘贴到这里。"
            />
          </label>
          <div className="pst-card-foot">
            <button type="button" className="pst-btn pst-btn-primary" onClick={submitPaste} disabled={busy !== null || pasteText.trim().length === 0}>
              载入并生成核心档案
            </button>
            <button type="button" className="pst-btn pst-btn-ghost" onClick={() => setPasteMode(false)}>取消</button>
            <span className="pst-hint">{pasteText.length.toLocaleString()} 字符</span>
          </div>
        </div>
      ) : null}

      {paper !== null && !editing ? (
        anchor ? (
          <div className="pst-anchor">
            <div className="pst-anchor-head">
              <div className="pst-anchor-title"><Icon name="shield" size={13} />全文核心档案 / Full-paper anchor</div>
              <span className="pst-lock"><Icon name="lock" size={10} />已锁定</span>
            </div>
            <div className="pst-anchor-section">
              <span className="pst-anchor-label">核心问题 / Core question</span>
              <Markdown text={anchor.coreQuestion} />
            </div>
            {Array.isArray(anchor.methodLine) && anchor.methodLine.length > 0 ? (
              <div className="pst-anchor-section">
                <span className="pst-anchor-label">方法主线 / Method line</span>
                <ol>{anchor.methodLine.map((step, index) => <li key={index}><Markdown text={step} /></li>)}</ol>
              </div>
            ) : null}
            {Array.isArray(anchor.premises) && anchor.premises.length > 0 ? (
              <div className="pst-anchor-section">
                <span className="pst-anchor-label">关键前置设定 / Premises</span>
                <ul>{anchor.premises.map((premise, index) => <li key={index}><Markdown text={premise} /></li>)}</ul>
              </div>
            ) : null}
            {anchor.contribution ? (
              <div className="pst-anchor-section">
                <span className="pst-anchor-label">核心贡献 / Contribution</span>
                <Markdown text={anchor.contribution} />
              </div>
            ) : null}
            {Array.isArray(anchor.keyTerms) && anchor.keyTerms.length > 0 ? (
              <div className="pst-anchor-section">
                <span className="pst-anchor-label">关键术语 / Key terms</span>
                <div className="pst-term-chips">
                  {anchor.keyTerms.map((term, index) => (
                    <span key={index} className="pst-term-chip" title={term.roleZh || term.meaningZh}>{term.termEn}{term.meaningZh ? ` · ${term.meaningZh}` : ''}</span>
                  ))}
                </div>
              </div>
            ) : null}
            {Array.isArray(anchor.sections) && anchor.sections.length > 0 ? (
              <details>
                <summary style={{ cursor: 'pointer', fontSize: 10.5, color: 'var(--dsw-alias-label-secondary)' }}>
                  章节地图 / Section map（{anchor.sections.length}）
                </summary>
                <ul>{anchor.sections.map((section, index) => <li key={index}><b>{section.name}</b>{section.purposeZh ? ` — ${section.purposeZh}` : ''}</li>)}</ul>
              </details>
            ) : null}
            <div className="pst-hint">
              {anchor.titleZh ? `${anchor.titleZh} · ` : ''}该档案只读，并会在每次解析、追问、找依据时与目标段落、术语表一起发送。
            </div>
          </div>
        ) : (
          <div className="pst-anchor-empty">
            <strong>{busyAnchor ? '正在通读全文…' : '全文核心档案尚未生成'}</strong>
            <p>生成后，局部提问会自动带上“核心问题 + 方法主线 + 前置设定”，避免丢失前文定义的符号与假设。</p>
            <button type="button" className="pst-btn pst-btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => void actions.buildAnchor(paper)} disabled={busy !== null}>
              {busyAnchor ? <Spin /> : <Icon name="spark" size={14} />}
              {busyAnchor ? '生成中…' : '提取全文核心档案'}
            </button>
          </div>
        )
      ) : null}
    </SectionCard>
  )
}

/* ------------------------------------------------------------- passage panel */

const ACTION_ORDER = ['translate', 'summarize', 'eli5', 'terms', 'quiz']

function PassagePanel({ studio }) {
  const { passage, setPassage, busy, actions, paper } = studio
  const [showPreview, setShowPreview] = React.useState(true)
  const canRun = busy === null && passage.trim().length > 0
  const [askFocus, setAskFocus] = React.useState(false)
  const askRef = React.useRef(null)

  React.useEffect(() => {
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && askFocus) {
        event.preventDefault()
        void actions.ask()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [actions, askFocus])

  return (
    <>
      <section className="pst-card">
        <div className="pst-card-head">
          <div className="pst-card-label"><span>当前精读段落</span><small>Current passage / formula</small></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="pst-count">{passage.length.toLocaleString()} / 12,000</span>
            <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost" onClick={() => setShowPreview(!showPreview)} aria-pressed={showPreview}>
              <Icon name="math" size={12} />
              {showPreview ? '收起预览' : 'LaTeX 预览'}
            </button>
          </div>
        </div>
        <div className="pst-card-body">
          <textarea
            className="pst-textarea"
            rows={8}
            value={passage}
            onChange={event => setPassage(event.target.value)}
            placeholder={'粘贴正在精读的段落或公式，例如：\n\nFor a token representation $h_t \\in \\mathbb{R}^{d}$, the gated update is\n$$\\Delta h_t = B\\,\\mathrm{diag}(g_t)\\,A h_t$$'}
            aria-label="当前精读段落 / Current passage"
          />
          <div className="pst-card-foot">
            <span className="pst-hint">行内 <code className="pst-code">$...$</code> 与块级 <code className="pst-code">$$...$$</code> 会渲染为公式。</span>
            <span className="pst-spacer" />
            {paper?.source === 'sample' ? (
              <button type="button" className="pst-btn pst-btn-sm" onClick={() => setPassage(SAMPLE_PASSAGE)}>填入示例段落</button>
            ) : null}
            {passage.length > 0 ? (
              <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost" onClick={() => setPassage('')}>清空</button>
            ) : null}
          </div>
          {showPreview && passage.trim().length > 0 ? (
            <div className="pst-preview">
              <div className="pst-preview-label"><span>LaTeX 预览 / Preview</span><span>KaTeX</span></div>
              <div className="pst-preview-body"><Markdown text={passage} /></div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="pst-card">
        <div className="pst-card-head">
          <div className="pst-card-label"><span>快捷动作</span><small>One-click reading actions</small></div>
          <span className="pst-count">上下文：全文档案 + 本段 + 术语表</span>
        </div>
        <div className="pst-card-body">
          <div className="pst-actions-grid">
            {ACTION_ORDER.map((mode) => {
              const meta = MODE_META[mode]
              const running = busy?.kind === mode
              return (
                <button
                  key={mode}
                  type="button"
                  className={`pst-action ${mode === 'quiz' ? 'is-wide' : ''}`.trim()}
                  onClick={() => void actions.runAction(mode)}
                  disabled={!canRun}
                  title={meta.desc}
                >
                  <span className="pst-action-icon">{running ? <Spin size={12} /> : <Icon name={meta.icon} size={13} />}</span>
                  <span className="pst-action-body">
                    <strong>{meta.label} <span style={{ fontWeight: 500, color: 'var(--dsw-alias-label-secondary)' }}>{meta.en}</span></strong>
                    <span>{meta.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {passage.trim().length === 0 ? (
            <span className="pst-hint">先粘贴段落或公式，快捷键动作才会启用。</span>
          ) : null}
        </div>
      </section>

      <section className="pst-card">
        <div className="pst-card-head">
          <div className="pst-card-label"><span>自定义提问</span><small>Custom ask</small></div>
        </div>
        <div className="pst-card-body">
          <textarea
            ref={askRef}
            className="pst-textarea"
            rows={3}
            value={studio.customQuestion}
            onChange={event => studio.setCustomQuestion(event.target.value)}
            onFocus={() => setAskFocus(true)}
            onBlur={() => setAskFocus(false)}
            placeholder="问任何问题，例如：为什么这里用 sigmoid 而不是 softmax？/ 这个假设在目标域标签分布变化时还成立吗？"
            aria-label="自定义提问 / Custom question"
          />
          <div className="pst-card-foot">
            <div className="pst-seg" role="group" aria-label="提问范围 / Scope">
              <button type="button" className={studio.scope === 'passage' ? 'is-active' : ''} onClick={() => studio.setScope('passage')}>当前段落</button>
              <button type="button" className={studio.scope === 'paper' ? 'is-active' : ''} onClick={() => studio.setScope('paper')} disabled={studio.paper === null}>整篇论文</button>
            </div>
            <span className="pst-spacer" />
            <span className="pst-hint"><span className="pst-kbd">⌘/Ctrl + ⏎</span> 发送</span>
            <button
              type="button"
              className="pst-btn pst-btn-primary"
              onClick={() => void actions.ask()}
              disabled={busy !== null || studio.customQuestion.trim().length === 0 || (studio.scope === 'paper' && studio.paper === null)}
            >
              {busy?.kind === 'custom' ? <Spin /> : <Icon name="send" size={13} />}
              提问 / Ask
            </button>
          </div>
        </div>
      </section>
    </>
  )
}

/* -------------------------------------------------------------- result cards */

function VerdictBadge({ verdict, verdictZh }) {
  const tone = verdict === 'supported' ? 'success' : verdict === 'partial' ? 'warn' : 'neutral'
  return <span className={`pst-badge pst-badge-${tone}`}>{verdictZh || verdict}</span>
}

function QuoteBlock({ quote, section, locationZh, verified, hint }) {
  return (
    <div>
      <blockquote className="pst-quote-en">{quote}</blockquote>
      <div className="pst-quote-meta">
        {section || locationZh ? <span>{[section, locationZh].filter(Boolean).join(' · ')}</span> : <span>原文 / paper</span>}
        {verified === true ? <span className="pst-badge pst-badge-success"><Icon name="check" size={10} />逐字核对通过</span> : null}
        {verified === false ? <span className="pst-badge pst-badge-warn">未能逐字核对，请人工确认</span> : null}
        {hint ? <span>{hint}</span> : null}
      </div>
    </div>
  )
}

function QuizCard({ card, studio }) {
  const questions = Array.isArray(card.payload?.questions) ? card.payload.questions : []
  return (
    <div className="pst-quiz">
      {questions.map((question, index) => {
        const state = studio.quiz[`${card.id}:${question.id}`] ?? {}
        const revealed = state.revealed === true
        const picked = Number.isInteger(state.picked) ? state.picked : null
        return (
          <div className="pst-question" key={question.id}>
            <div className="pst-question-head">
              <span className="pst-question-num">{index + 1}</span>
              <span className="pst-question-kind">{question.kind}</span>
              {revealed && picked !== null ? (
                <span className={`pst-badge ${picked === question.answerIndex ? 'pst-badge-success' : 'pst-badge-error'}`} style={{ marginLeft: 'auto' }}>
                  {picked === question.answerIndex ? '答对了 / Correct' : '再想想 / Not quite'}
                </span>
              ) : null}
            </div>
            <div className="pst-question-text"><Markdown text={question.question} /></div>
            <div className="pst-options" role="group" aria-label={`第 ${index + 1} 题选项`}>
              {question.options.map((option, optionIndex) => {
                const pickedHere = picked === optionIndex
                const isCorrect = revealed && optionIndex === question.answerIndex
                const isWrong = revealed && pickedHere && !isCorrect
                const classes = ['pst-option']
                if (!revealed && pickedHere) classes.push('is-picked')
                if (isCorrect) classes.push('is-correct')
                if (isWrong) classes.push('is-wrong')
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    className={classes.join(' ')}
                    disabled={revealed}
                    aria-pressed={pickedHere}
                    onClick={() => studio.setQuizState(`${card.id}:${question.id}`, { picked: optionIndex })}
                  >
                    <span className="pst-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                    <span><InlineText text={option} /></span>
                  </button>
                )
              })}
            </div>
            <div className="pst-reveal-row">
              <button
                type="button"
                className="pst-btn pst-btn-sm"
                onClick={() => studio.setQuizState(`${card.id}:${question.id}`, { revealed: !revealed })}
              >
                {revealed ? '收起解析' : picked === null ? '展开答案与解析' : '查看对错与解析'}
              </button>
              {!revealed && picked === null ? <span className="pst-hint">可以先选一个答案，再展开解析；也可以直接查看。</span> : null}
            </div>
            {revealed ? (
              <div className="pst-explanation">
                <div style={{ marginBottom: 3 }}>
                  <strong>正确答案：{String.fromCharCode(65 + question.answerIndex)}</strong>
                </div>
                <Markdown text={question.explanation} />
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function ResultBody({ card, studio }) {
  const payload = card.payload ?? {}
  if (card.mode === 'translate') {
    return (
      <>
        <div className="pst-lang pst-lang-zh"><span className="pst-lang-tag">中文译文 / Translation</span><Markdown text={payload.translation ?? ''} /></div>
        {Array.isArray(payload.termPairs) && payload.termPairs.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">术语对照 / Terminology</span>
            <table className="pst-term-table">
              <thead><tr><th style={{ width: '46%' }}>English</th><th>中文</th></tr></thead>
              <tbody>{payload.termPairs.map((pair, index) => (
                <tr key={index}><td className="pst-term-en">{pair.en}</td><td>{pair.zh}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : null}
        {payload.notes ? <div className="pst-kv"><span className="pst-kv-label">译注 / Translator's note</span><Markdown text={payload.notes} /></div> : null}
      </>
    )
  }
  if (card.mode === 'summarize') {
    return (
      <>
        <div className="pst-kv"><span className="pst-kv-label">核心论点 / Core claim</span><Markdown text={payload.coreClaim ?? ''} /></div>
        {Array.isArray(payload.structure) && payload.structure.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">逻辑结构 / Structure</span>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {payload.structure.map((item, index) => (
                <li key={index}><b>{item.labelZh || '步骤'}：</b><Markdown text={item.pointZh} /></li>
              ))}
            </ul>
          </div>
        ) : null}
        {payload.roleInPaper ? <div className="pst-kv"><span className="pst-kv-label">在全文中的作用 / Role in paper</span><Markdown text={payload.roleInPaper} /></div> : null}
        {payload.keySentenceEn ? (
          <div className="pst-kv"><span className="pst-kv-label">代表句 / Key sentence</span>
            <blockquote className="pst-quote-en">{payload.keySentenceEn}</blockquote>
          </div>
        ) : null}
      </>
    )
  }
  if (card.mode === 'eli5') {
    return (
      <>
        <div className="pst-lang pst-lang-zh"><span className="pst-lang-tag">一句话直觉 / One sentence</span><Markdown text={payload.oneSentence ?? ''} /></div>
        {payload.analogy ? <div className="pst-kv"><span className="pst-kv-label">日常类比 / Analogy</span><Markdown text={payload.analogy} /></div> : null}
        {Array.isArray(payload.walkthrough) && payload.walkthrough.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">分层理解 / Walkthrough</span>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {payload.walkthrough.map((step, index) => (
                <li key={index}><b>{step.titleZh || `第 ${index + 1} 层`}：</b><Markdown text={step.textZh} /></li>
              ))}
            </ol>
          </div>
        ) : null}
        {payload.whyItWorks ? <div className="pst-kv"><span className="pst-kv-label">为什么成立 / Why it works</span><Markdown text={payload.whyItWorks} /></div> : null}
        {payload.caveat ? <div className="pst-notice pst-notice-info"><Icon name="shield" size={13} /><div className="pst-notice-body"><b>直觉边界 / Caveat：</b>{payload.caveat}</div></div> : null}
      </>
    )
  }
  if (card.mode === 'terms') {
    const terms = Array.isArray(payload.terms) ? payload.terms : []
    return (
      <>
        <table className="pst-term-table">
          <thead><tr><th>术语 / Term</th><th>中文含义</th><th>在本文中的作用</th><th>首次语境</th></tr></thead>
          <tbody>
            {terms.map((term, index) => (
              <tr key={index}>
                <td className="pst-term-en">{term.termEn}{term.expansion ? <div className="pst-term-note">{term.expansion}</div> : null}</td>
                <td>{term.meaningZh}</td>
                <td>{term.roleZh}</td>
                <td className="pst-term-note">{term.firstContextZh}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="pst-card-foot">
          <button type="button" className="pst-btn pst-btn-sm" onClick={() => studio.actions.mergeIntoGlossary(terms)}>
            <Icon name="plus" size={12} />全部加入术语表
          </button>
          <span className="pst-hint">解析时已自动同步；若你删掉了某些条目，可在这里补回。</span>
        </div>
      </>
    )
  }
  if (card.mode === 'quiz') return <QuizCard card={card} studio={studio} />
  if (card.mode === 'evidence') {
    return (
      <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <VerdictBadge verdict={payload.verdict} verdictZh={payload.verdictZh} />
          <span className="pst-hint">依据只允许逐字引用；未匹配到原文的引文会被标出。</span>
        </div>
        {Array.isArray(payload.quotes) && payload.quotes.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">原文摘录 / Verbatim quotes</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {payload.quotes.map((quote, index) => (
                <QuoteBlock key={index} quote={quote.quote} section={quote.section} locationZh={quote.locationZh} verified={quote.verified} />
              ))}
            </div>
          </div>
        ) : (
          <div className="pst-anchor-empty"><strong>没有可用的原文引用</strong><p>模型未在原文中找到逐字匹配的句子。</p></div>
        )}
        <div className="pst-kv"><span className="pst-kv-label">中文解读 / Reading</span><Markdown text={payload.readingZh ?? ''} /></div>
        {payload.limitZh ? <div className="pst-kv"><span className="pst-kv-label">边界 / Limits</span><Markdown text={payload.limitZh} /></div> : null}
        {payload.verificationNote ? <div className="pst-notice pst-notice-info"><Icon name="shield" size={13} /><div className="pst-notice-body">{payload.verificationNote}</div></div> : null}
      </>
    )
  }
  if (card.mode === 'custom') {
    const paperText = studio.paper?.text ?? ''
    return (
      <>
        <div className="pst-lang pst-lang-zh"><span className="pst-lang-tag">回答 / Answer</span><Markdown text={payload.answer ?? ''} /></div>
        {Array.isArray(payload.support) && payload.support.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">原文支持 / Support</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {payload.support.map((item, index) => {
                const verified = paperText.length > 0 ? normalizeQuote(paperText).includes(normalizeQuote(item.quote)) : false
                return <QuoteBlock key={index} quote={item.quote} verified={verified} hint={item.hint} />
              })}
            </div>
          </div>
        ) : null}
        {Array.isArray(payload.followups) && payload.followups.length > 0 ? (
          <div className="pst-kv">
            <span className="pst-kv-label">可以继续追问 / Follow-ups</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {payload.followups.map((question, index) => (
                <button
                  key={index}
                  type="button"
                  className="pst-btn pst-btn-sm"
                  onClick={() => { studio.setCustomQuestion(question); if (card.scope === 'paper' || card.scope === 'passage') studio.setScope(card.scope) }}
                  title="填入提问框 / Fill the question box"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </>
    )
  }
  return null
}

function ResultCard({ card, studio }) {
  const meta = MODE_META[card.mode] ?? { label: card.mode, en: card.mode }
  return (
    <article className="pst-result">
      <header className="pst-result-head">
        <div className="pst-result-title">
          <span className="pst-badge pst-badge-brand">{meta.label} · {meta.en}</span>
          <strong>{card.mode === 'custom' || card.mode === 'evidence' ? (card.question || card.title) : meta.label}</strong>
          <span className="pst-result-sub">{new Date(card.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}{card.model ? ` · ${card.model}` : ''}</span>
        </div>
        <div className="pst-result-actions">
          <button
            type="button"
            className="pst-btn pst-btn-sm"
            title="编辑 AI 输出后归档到结构化笔记 / Edit and save to the notebook"
            onClick={() => studio.openNoteEditor({
              title: card.mode === 'custom' || card.mode === 'evidence' ? `${meta.label}：${card.question || card.title}` : `${meta.label}：${(card.target || '').slice(0, 40)}`,
              section: '',
              tags: meta.label,
              body: cardMarkdown(card),
              sourceCardId: card.id,
            })}
          >
            <Icon name="edit" size={12} />
            编辑并加入笔记
          </button>
          <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon" onClick={() => void studio.actions.copyCard(card)} title="复制 Markdown" aria-label="复制 Markdown">
            <Icon name="copy" size={13} />
          </button>
          <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon pst-btn-danger" onClick={() => studio.actions.deleteCard(card.id)} title="删除这条解析" aria-label="删除">
            <Icon name="trash" size={13} />
          </button>
        </div>
      </header>
      <div className="pst-result-body">
        <ResultBody card={card} studio={studio} />
      </div>
      {card.mode !== 'custom' && card.mode !== 'evidence' && card.target ? (
        <footer className="pst-result-foot">
          <span className="pst-hint" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>目标段落：{snippetText(card.target, 90)}</span>
          <span className="pst-hint">
            {card.context
              ? `本次上下文：${card.context.anchor ? (card.context.anchorStale ? '旧全文档案（待更新）' : '全文核心档案') : '无全文档案'} · 段落 · 术语表 ${card.context.glossary} 条${card.context.paperChars > 90000 ? ' · 全文按首尾窗口' : ''}`
              : '本次上下文：段落 · 术语表'}
          </span>
        </footer>
      ) : null}
    </article>
  )
}

function snippetText(text, max) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function EvidencePanel({ studio }) {
  const { busy, actions, evidenceQuery, setEvidenceQuery, paper } = studio
  const disabled = busy !== null || evidenceQuery.trim().length === 0 || paper === null
  return (
    <section className="pst-evidence">
      <div className="pst-evidence-head">
        <Icon name="evidence" size={15} />
        <strong>寻找原文依据 / Find evidence</strong>
        <small>结论判断 · 逐字引用 · 中文解读</small>
      </div>
      <div className="pst-evidence-body">
        <div className="pst-ask-row">
          <input
            className="pst-input"
            value={evidenceQuery}
            onChange={event => setEvidenceQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void actions.findEvidence() } }}
            placeholder="例如：找到支持方法 A 比基线收敛更快的原文"
            aria-label="要核对的原文主张 / Claim to check"
          />
          <button type="button" className="pst-btn pst-btn-primary" onClick={() => void actions.findEvidence()} disabled={disabled}>
            {busy?.kind === 'evidence' ? <Spin /> : <Icon name="evidence" size={13} />}
            检索依据
          </button>
        </div>
        <div className="pst-card-foot">
          <button type="button" className="pst-btn pst-btn-sm pst-btn-ghost pst-evidence-example" onClick={() => setEvidenceQuery(EVIDENCE_EXAMPLE)}>
            <Icon name="fill" size={12} />示例：{EVIDENCE_EXAMPLE}
          </button>
          <span className="pst-hint">模型必须给出“明确支持 / 部分支持 / 原文未提及”；引文会与原文逐字比对，未命中的会给出警告标记。</span>
        </div>
      </div>
    </section>
  )
}

function AnalysisTab({ studio }) {
  const { cards, busy } = studio
  const loading = busy !== null && ['translate', 'summarize', 'eli5', 'terms', 'quiz', 'custom', 'evidence'].includes(busy.kind)
  return (
    <div className="pst-scroll">
      <EvidencePanel studio={studio} />
      {loading ? (
        <div className="pst-skeleton" role="status" aria-label={busy.label}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' }}>
            <Spin size={12} />{busy.label}
          </div>
          <div className="pst-skeleton-line" style={{ width: '92%' }} />
          <div className="pst-skeleton-line" style={{ width: '81%' }} />
          <div className="pst-skeleton-line" style={{ width: '66%' }} />
        </div>
      ) : null}
      {cards.length === 0 && !loading ? (
        <div className="pst-empty">
          <div className="pst-empty-mark"><Icon name="evidence" size={24} /></div>
          <strong>这里会积累每个段落的循证解析</strong>
          <p>先在左侧粘贴局部段落，点一个快捷动作；或在上方输入一句主张，让模型在整篇论文中找逐字原文。</p>
          <div className="pst-empty-steps">
            <span className="pst-step-chip">载入全文或示例论文</span>
            <span className="pst-step-chip">粘贴公式段落</span>
            <span className="pst-step-chip">通俗解释 / 找依据 / 练习题</span>
            <span className="pst-step-chip">编辑后存入笔记</span>
          </div>
        </div>
      ) : null}
      {cards.length > 0 ? (
        <div className="pst-card-list">
          {cards.map(card => <ResultCard key={card.id} card={card} studio={studio} />)}
        </div>
      ) : null}
    </div>
  )
}

/* ----------------------------------------------------------------- glossary */

const EMPTY_GLOSSARY_FORM = { id: '', symbolLatex: '', termEn: '', meaningZh: '', roleZh: '', firstContextZh: '' }

function GlossaryTab({ studio }) {
  const { glossary, busy, syncing, actions, passage } = studio
  const [query, setQuery] = React.useState('')
  const [form, setForm] = React.useState(null)
  const [filter, setFilter] = React.useState('all')
  const filtered = glossary.filter((entry) => {
    if (filter === 'auto' && entry.addedBy !== 'auto') return false
    if (filter === 'manual' && entry.addedBy !== 'manual') return false
    const needle = query.trim().toLowerCase()
    if (needle.length === 0) return true
    return [entry.termEn, entry.symbolLatex, entry.meaningZh, entry.roleZh, entry.firstContextZh]
      .some(value => String(value ?? '').toLowerCase().includes(needle))
  })

  const submit = () => {
    if (form === null) return
    if (form.termEn.trim().length === 0 && form.symbolLatex.trim().length === 0) return
    actions.saveGlossaryEntry({
      ...form,
      id: form.id || undefined,
      symbolLatex: form.symbolLatex.replace(/^\$+|\$+$/g, '').trim(),
      termEn: form.termEn.trim(),
      meaningZh: form.meaningZh.trim(),
      roleZh: form.roleZh.trim(),
      firstContextZh: form.firstContextZh.trim(),
    })
    setForm(null)
  }

  return (
    <div className="pst-scroll">
      <div className="pst-toolbar">
        <button type="button" className="pst-btn pst-btn-primary" onClick={() => void actions.syncGlossary()} disabled={busy !== null || syncing || passage.trim().length === 0}>
          {syncing ? <Spin /> : <Icon name="refresh" size={13} />}
          增量同步新符号
        </button>
        <button type="button" className="pst-btn" onClick={() => setForm({ ...EMPTY_GLOSSARY_FORM })}>
          <Icon name="plus" size={13} />
          手动新增
        </button>
        <input className="pst-input" value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索术语 / 符号 / 含义" aria-label="搜索术语" />
      </div>
      <div className="pst-card-foot">
        <div className="pst-seg" role="group" aria-label="条目来源筛选">
          <button type="button" className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>全部 {glossary.length}</button>
          <button type="button" className={filter === 'auto' ? 'is-active' : ''} onClick={() => setFilter('auto')}>自动同步</button>
          <button type="button" className={filter === 'manual' ? 'is-active' : ''} onClick={() => setFilter('manual')}>手动</button>
        </div>
        <span className="pst-spacer" />
        <span className="pst-hint">每次解析后会自动抽取；也可随时点“增量同步”。</span>
      </div>

      {form !== null ? (
        <div className="pst-form-panel">
          <div className="pst-form-grid">
            <label className="pst-field"><span>符号（LaTeX，可选）</span>
              <input className="pst-input" value={form.symbolLatex} onChange={event => setForm({ ...form, symbolLatex: event.target.value })} placeholder="例如 \\Delta h_t 或 g_t" />
            </label>
            <label className="pst-field"><span>英文原词 / Term</span>
              <input className="pst-input" value={form.termEn} onChange={event => setForm({ ...form, termEn: event.target.value })} placeholder="例如 gate vector" />
            </label>
            <label className="pst-field is-wide"><span>中文含义</span>
              <input className="pst-input" value={form.meaningZh} onChange={event => setForm({ ...form, meaningZh: event.target.value })} placeholder="一句话说明它是什么" />
            </label>
            <label className="pst-field is-wide"><span>物理 / 算法说明</span>
              <input className="pst-input" value={form.roleZh} onChange={event => setForm({ ...form, roleZh: event.target.value })} placeholder="它在方法中承担什么作用、取值范围或维度" />
            </label>
            <label className="pst-field is-wide"><span>首次出现语境</span>
              <input className="pst-input" value={form.firstContextZh} onChange={event => setForm({ ...form, firstContextZh: event.target.value })} placeholder="例如：出现在门控公式的指数项" />
            </label>
          </div>
          <div className="pst-card-foot">
            <button type="button" className="pst-btn pst-btn-primary" onClick={submit} disabled={form.termEn.trim().length === 0 && form.symbolLatex.trim().length === 0}>
              {form.id ? '保存修改' : '添加到术语表'}
            </button>
            <button type="button" className="pst-btn pst-btn-ghost" onClick={() => setForm(null)}>取消</button>
            {form.symbolLatex.trim() ? <span className="pst-hint">预览：<MathPart latex={form.symbolLatex.replace(/^\$+|\$+$/g, '')} /></span> : null}
          </div>
        </div>
      ) : null}

      {glossary.length === 0 ? (
        <div className="pst-empty">
          <div className="pst-empty-mark"><Icon name="tag" size={24} /></div>
          <strong>术语与符号追踪本还是空的</strong>
          <p>每次生成解析后，插件会自动从“已读段落 + 全文”抽取核心名词与符号；你也可以随时点“增量同步新符号”，或手动新增条目。</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="pst-empty"><strong>没有匹配的条目</strong><p>换一个关键词，或把筛选切回“全部”。</p></div>
      ) : (
        <div className="pst-table-wrap">
          <table className="pst-glossary">
            <thead>
              <tr>
                <th className="pst-col-term">符号 / 英文原词</th>
                <th>中文含义</th>
                <th>物理 / 算法说明</th>
                <th>首次出现语境</th>
                <th className="pst-col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <div className="pst-symbol-cell">
                      {entry.symbolLatex ? <MathPart latex={entry.symbolLatex} /> : null}
                      <span className="pst-term-en">{entry.termEn}</span>
                    </div>
                    <div style={{ marginTop: 2 }}>
                      <span className={`pst-source-tag ${entry.addedBy === 'manual' ? 'manual' : ''}`}>{entry.addedBy === 'manual' ? '手动' : '自动'}</span>
                      {entry.expansion ? <span className="pst-term-note"> {entry.expansion}</span> : null}
                    </div>
                  </td>
                  <td>{entry.meaningZh || '—'}</td>
                  <td>{entry.roleZh || '—'}</td>
                  <td className="pst-term-note">{entry.firstContextZh || '—'}</td>
                  <td className="pst-col-actions">
                    <button
                      type="button"
                      className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon"
                      title="编辑"
                      aria-label="编辑条目"
                      onClick={() => setForm({
                        id: entry.id,
                        symbolLatex: entry.symbolLatex ?? '',
                        termEn: entry.termEn ?? '',
                        meaningZh: entry.meaningZh ?? '',
                        roleZh: entry.roleZh ?? '',
                        firstContextZh: entry.firstContextZh ?? '',
                      })}
                    >
                      <Icon name="edit" size={12} />
                    </button>
                    <button
                      type="button"
                      className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon pst-btn-danger"
                      title="删除"
                      aria-label="删除条目"
                      onClick={() => actions.deleteGlossaryEntry(entry.id)}
                    >
                      <Icon name="trash" size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------------- notebook */

function NotebookTab({ studio }) {
  const { notes, paper, anchor, busy, actions } = studio
  const [tag, setTag] = React.useState('all')
  const [section, setSection] = React.useState('all')
  const tags = React.useMemo(() => {
    const set = new Set()
    notes.forEach(note => (note.tags ?? []).forEach(item => set.add(item)))
    return [...set]
  }, [notes])
  const sections = React.useMemo(() => {
    const set = new Set()
    notes.forEach(note => { if (note.section) set.add(note.section) })
    return [...set]
  }, [notes])
  const visible = notes.filter((note) => {
    if (tag !== 'all' && !(note.tags ?? []).includes(tag)) return false
    if (section !== 'all' && note.section !== section) return false
    return true
  })

  return (
    <div className="pst-scroll">
      <div className="pst-toolbar">
        <button type="button" className="pst-btn pst-btn-primary" onClick={() => studio.openNoteEditor({ title: '', section: '', tags: '', body: '' })}>
          <Icon name="plus" size={13} />
          新建笔记
        </button>
        <button type="button" className="pst-btn" onClick={() => void actions.exportNotes()} disabled={busy !== null}>
          <Icon name="download" size={13} />
          导出整篇 Markdown
        </button>
        <select className="pst-select" style={{ width: 'auto', minWidth: 110 }} value={section} onChange={event => setSection(event.target.value)} aria-label="按章节筛选 / Filter by section">
          <option value="all">全部章节</option>
          {sections.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
        <span className="pst-spacer" />
        <span className="pst-hint">{notes.length} 条笔记 · {studio.glossary.length} 条术语{paper === null ? ' · 未载入论文时使用通用标题' : ''}</span>
      </div>
      {tags.length > 0 ? (
        <div className="pst-tag-filter">
          <button type="button" className={tag === 'all' ? 'is-active' : ''} onClick={() => setTag('all')}>全部</button>
          {tags.map(item => (
            <button key={item} type="button" className={tag === item ? 'is-active' : ''} onClick={() => setTag(item)}>{item}</button>
          ))}
        </div>
      ) : null}

      {notes.length === 0 ? (
        <div className="pst-empty">
          <div className="pst-empty-mark"><Icon name="book" size={24} /></div>
          <strong>把 AI 的输出变成你自己的笔记</strong>
          <p>在“解析与循证”里点任意卡片右上角的“编辑并加入笔记”，修改润色后归档到这里；也可以直接新建自由笔记。全部数据保存在本机 localStorage，刷新不丢失。</p>
          <div className="pst-empty-steps">
            <span className="pst-step-chip">编辑 AI 解析</span>
            <span className="pst-step-chip">打标签 / 归属章节</span>
            <span className="pst-step-chip">导出整篇 Markdown</span>
          </div>
        </div>
      ) : visible.length === 0 ? (
        <div className="pst-empty"><strong>这个标签下还没有笔记</strong><p>切换到“全部”，或给笔记补上这个标签。</p></div>
      ) : (
        <div className="pst-notes">
          {visible.map(note => (
            <article className="pst-note" key={note.id}>
              <header className="pst-note-head">
                <div style={{ minWidth: 0 }}>
                  <div className="pst-note-title">{note.title}</div>
                  <div className="pst-note-meta">
                    {note.section ? <span>章节：{note.section}</span> : null}
                    {(note.tags ?? []).map(item => <span className="pst-tag" key={item}>{item}</span>)}
                    <span>更新于 {new Date(note.updatedAt || note.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
                <div className="pst-note-actions">
                  <button
                    type="button"
                    className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon"
                    title="编辑笔记"
                    aria-label="编辑笔记"
                    onClick={() => studio.openNoteEditor(note)}
                  >
                    <Icon name="edit" size={13} />
                  </button>
                  <button
                    type="button"
                    className="pst-btn pst-btn-sm pst-btn-ghost pst-btn-icon pst-btn-danger"
                    title="删除笔记"
                    aria-label="删除笔记"
                    onClick={() => void actions.deleteNote(note.id)}
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              </header>
              <div className="pst-note-body"><Markdown text={note.body} /></div>
            </article>
          ))}
        </div>
      )}
      {anchor ? <span className="pst-hint">导出会包含：全文核心档案、术语与符号表、全部笔记。锚定章节：{anchor.sections?.length ?? 0} 个。</span> : null}
    </div>
  )
}

/* -------------------------------------------------------------- note dialog */

function NoteEditorDialog({ studio }) {
  const draft = studio.noteEditor
  const [title, setTitle] = React.useState('')
  const [section, setSection] = React.useState('')
  const [tags, setTags] = React.useState('')
  const [body, setBody] = React.useState('')
  const [preview, setPreview] = React.useState(false)
  const sectionId = React.useId ? React.useId() : 'pst-sections'

  React.useEffect(() => {
    if (draft === null) return
    setTitle(draft.title ?? '')
    setSection(draft.section ?? '')
    setTags(Array.isArray(draft.tags) ? draft.tags.join(', ') : (draft.tags ?? ''))
    setBody(draft.body ?? '')
    setPreview(false)
  }, [draft])

  if (draft === null) return null

  const initialTags = Array.isArray(draft.tags) ? draft.tags.join(', ') : (draft.tags ?? '')
  const dirty = title !== (draft.title ?? '') || section !== (draft.section ?? '') || tags !== initialTags || body !== (draft.body ?? '')

  const requestClose = async () => {
    if (!dirty) {
      studio.closeNoteEditor()
      return
    }
    const confirmed = await studio.askConfirm({
      title: '放弃未保存的笔记？',
      description: '当前修改还没有保存，关闭后会丢失。',
      body: '如需保留，请先点“保存到笔记本”。',
      confirmLabel: '放弃编辑',
    })
    if (confirmed) studio.closeNoteEditor()
  }

  return (
    <Dialog
      title="编辑并加入结构化笔记"
      description="AI 的输出先成为可修改的草稿。润色成你自己的理解后，再归档进笔记本。 / Edit the AI output before archiving it."
      onClose={() => void requestClose()}
      escape={studio.confirmState === null || studio.confirmState === undefined}
      footer={(
        <>
          <span className="pst-hint">保存在本机 localStorage，刷新不丢失。</span>
          <div className="pst-right-actions">
            <button type="button" className="pst-btn" onClick={() => setPreview(!preview)}>{preview ? '继续编辑' : '预览 Markdown'}</button>
            <button type="button" className="pst-btn pst-btn-ghost" onClick={studio.closeNoteEditor}>取消</button>
            <button
              type="button"
              className="pst-btn pst-btn-primary"
              onClick={() => studio.saveNoteEditor({ ...draft, title, section, tags, body })}
              disabled={body.trim().length === 0}
            >
              <Icon name="book" size={13} />
              保存到笔记本
            </button>
          </div>
        </>
      )}
    >
      <div className="pst-form-grid">
        <label className="pst-field"><span>笔记标题 / Title</span>
          <input className="pst-input" value={title} onChange={event => setTitle(event.target.value)} placeholder="例如：门控更新的直觉与边界" />
        </label>
        <label className="pst-field"><span>章节 / Section</span>
          <input className="pst-input" list={sectionId} value={section} onChange={event => setSection(event.target.value)} placeholder="例如 2.2 Token-conditioned gated adapter" />
          <datalist id={sectionId}>
            {(studio.anchor?.sections ?? []).map(item => <option key={item.name} value={item.name} />)}
          </datalist>
        </label>
        <label className="pst-field is-wide"><span>标签 / Tags（逗号分隔）</span>
          <input className="pst-input" value={tags} onChange={event => setTags(event.target.value)} placeholder="例如：直觉, 假设, 待复习" />
        </label>
      </div>
      {preview ? (
        <div className="pst-preview-body" style={{ maxHeight: 360 }}><Markdown text={body} /></div>
      ) : (
        <label className="pst-field"><span>正文 / Markdown body</span>
          <textarea className="pst-textarea is-code" rows={14} value={body} onChange={event => setBody(event.target.value)} />
        </label>
      )}
    </Dialog>
  )
}

function ConfirmDialog({ studio }) {
  const state = studio.confirmState
  if (state === null || state === undefined) return null
  return (
    <Dialog
      title={state.title}
      description={state.description}
      onClose={() => studio.answerConfirm(false)}
      footer={(
        <>
          <span className="pst-hint">按 Esc 取消 / Press Esc to cancel</span>
          <div className="pst-right-actions">
            <button type="button" className="pst-btn pst-btn-ghost" onClick={() => studio.answerConfirm(false)}>取消</button>
            <button type="button" className="pst-btn pst-btn-primary" onClick={() => studio.answerConfirm(true)}>{state.confirmLabel || '确认'}</button>
          </div>
        </>
      )}
    >
      <p style={{ margin: 0, fontSize: 12, lineHeight: 1.65 }}>
        {state.body || '此操作不可撤销，请确认后继续。'}
      </p>
    </Dialog>
  )
}

/* ----------------------------------------------------------------- workspace */

const TABS = [
  { id: 'analysis', label: '解析与循证', en: 'Analysis & Evidence', icon: 'evidence' },
  { id: 'glossary', label: '术语与符号', en: 'Glossary & Notation', icon: 'tag' },
  { id: 'notebook', label: '结构化笔记', en: 'Research Notebook', icon: 'book' },
]

export function PaperStudioWorkspace({ studio, onClose }) {
  const { paper, anchor, busy, tab, setTab, workspace, noteEditor, confirmState } = studio
  const shellRef = React.useRef(null)
  useEscape(noteEditor === null && (confirmState === null || confirmState === undefined), onClose)
  React.useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.requestAnimationFrame(() => shellRef.current?.focus?.())
    return () => { document.body.style.overflow = previous }
  }, [])

  React.useEffect(() => {
    if (noteEditor !== null) return undefined
    if (confirmState !== null && confirmState !== undefined) return undefined
    const shell = shellRef.current
    if (shell === null) return undefined
    const trap = (event) => {
      if (event.key !== 'Tab') return
      const nodes = [...shell.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter(node => node.offsetParent !== null)
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    shell.addEventListener('keydown', trap)
    return () => shell.removeEventListener('keydown', trap)
  }, [noteEditor, confirmState])
  const dialogWasOpen = React.useRef(false)
  React.useEffect(() => {
    const dialogOpen = noteEditor !== null || (confirmState !== null && confirmState !== undefined)
    if (dialogOpen) {
      dialogWasOpen.current = true
      return
    }
    if (dialogWasOpen.current && (document.activeElement === document.body || document.activeElement === null)) {
      dialogWasOpen.current = false
      shellRef.current?.focus?.()
    }
  }, [noteEditor, confirmState])

  const counts = {
    analysis: workspace.cards.length,
    glossary: workspace.glossary.length,
    notebook: workspace.notes.length,
  }

  return createPortal(
    <div className="pst-root">
      <style>{CSS}</style>
      <div
        className="pst-backdrop"
        role="presentation"
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      >
        <div className="pst-shell" ref={shellRef} role="dialog" aria-modal="true" aria-labelledby="pst-title" tabIndex={-1}>
          <header className="pst-head">
            <div className="pst-brand">
              <span className="pst-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 4h9l4 4v12H5z" />
                  <path d="M14 4v4h4" />
                  <path d="M8 13h6M8 16.5h4" />
                  <circle cx="16.5" cy="16.5" r="3.2" />
                  <path d="M18.9 18.9L21 21" />
                </svg>
              </span>
              <div style={{ minWidth: 0 }}>
                <h2 className="pst-title" id="pst-title">PaperStudio<small>全能科研论文精读助手 / Full-paper reading studio</small></h2>
                <p className="pst-sub">全文锚定 · 局部精读 · 原文循证 · 术语与符号沉淀 · 结构化笔记。每个局部提问都自动带上“全文核心档案 + 目标段落 + 术语表”。</p>
              </div>
            </div>
            <div className="pst-head-right">
              {busy !== null ? <span className="pst-chip"><Spin size={11} />{busy.label}</span> : null}
              <span className="pst-chip" title={paper?.title ?? '未载入论文'}>
                <strong>{paper ? snippetText(paper.title, 28) : '未载入论文'}</strong>
                {paper ? ` · ${paper.text.length.toLocaleString()} 字符` : ''}
              </span>
              <span className="pst-chip">
                <STATUS_DOT state={paper === null ? '' : anchor ? 'ok' : 'warn'} />
                {paper === null ? '等待论文' : anchor ? '档案已锁定' : '档案待生成'}
              </span>
              <button type="button" className="pst-close pst-focusable" onClick={onClose} aria-label="关闭工作台 / Close">
                <Icon name="close" size={16} />
              </button>
            </div>
          </header>

          <div className="pst-body">
            <div className="pst-left">
              <PaperPanel studio={studio} />
              <PassagePanel studio={studio} />
              <p className="pst-hint" style={{ margin: '0 2px' }}>
                数据保存在本机浏览器 localStorage；分析请求会发送给你当前选择的模型路由 / Requests go to your selected model route.
              </p>
            </div>

            <div className="pst-right">
              <div className="pst-tabs" role="tablist" aria-label="PaperStudio 结果区 / Result tabs">
                {TABS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`pst-tab-${item.id}`}
                    aria-controls={`pst-panel-${item.id}`}
                    aria-selected={tab === item.id}
                    className={`pst-tab ${tab === item.id ? 'is-active' : ''}`.trim()}
                    onClick={() => setTab(item.id)}
                  >
                    <Icon name={item.icon} size={13} />
                    {item.label}
                    <small>{item.en}</small>
                    {counts[item.id] > 0 ? <span className="pst-tab-badge">{counts[item.id]}</span> : null}
                  </button>
                ))}
                <span className="pst-tab-spacer" />
              </div>
              {studio.storageFailed ? (
                <div style={{ padding: '8px 14px 0' }}>
                  <div className="pst-notice pst-notice-error" role="alert">
                    <Icon name="shield" size={14} />
                    <div className="pst-notice-body">
                      <b>无法写入浏览器本地存储</b>（可能是空间不足或站点数据被禁用）。当前笔记与术语可能无法在刷新后保留，请立即点“导出整篇 Markdown”备份。
                    </div>
                  </div>
                </div>
              ) : null}
              <NoticeBar studio={studio} />
              <div className="pst-tabpanel" role="tabpanel" id={`pst-panel-${tab}`} aria-labelledby={`pst-tab-${tab}`}>
                {tab === 'analysis' ? <AnalysisTab studio={studio} /> : null}
                {tab === 'glossary' ? <GlossaryTab studio={studio} /> : null}
                {tab === 'notebook' ? <NotebookTab studio={studio} /> : null}
              </div>
            </div>
          </div>
        </div>
      </div>
      <NoteEditorDialog studio={studio} />
      <ConfirmDialog studio={studio} />
    </div>,
    document.body,
  )
}

/* --------------------------------------------------------------------- dock */

export function PaperStudioDock({ sessionId, runCommand }) {
  const open = useOpen(sessionId)
  const studio = useStudio(sessionId, runCommand)
  const launcherRef = React.useRef(null)
  const wasOpen = React.useRef(open)
  const close = React.useCallback(() => publishOpen(sessionId, false), [sessionId])

  React.useEffect(() => {
    if (wasOpen.current && !open) {
      window.requestAnimationFrame(() => launcherRef.current?.focus())
    }
    wasOpen.current = open
  }, [open])

  return (
    <div className="pst-root">
      <style>{CSS}</style>
      <div className="pst-dock">
        <button
          ref={launcherRef}
          type="button"
          className="pst-launch"
          onClick={() => publishOpen(sessionId, true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="打开 PaperStudio 科研精读工作台 / Open PaperStudio"
        >
          <span className="pst-launch-mark" aria-hidden="true">PS</span>
          PaperStudio 科研精读 / Paper reading studio
        </button>
      </div>
      {open ? <PaperStudioWorkspace studio={studio} onClose={close} /> : null}
    </div>
  )
}

export function PaperStudioCommandRow({ node, sessionId }) {
  const outcome = node?.outcome
  const failed = outcome !== null && outcome !== undefined && outcome.kind === 'error'
  const errorText = failed ? String(outcome?.text ?? '').split('\n')[0].slice(0, 140) : ''
  return (
    <div className="pst-root">
      <style>{CSS}</style>
      <button
        type="button"
        className="pst-command-row"
        onClick={() => publishOpen(sessionId, true)}
        title="打开 PaperStudio 工作台 / Open the PaperStudio workspace"
      >
        <span className="pst-command-mark" aria-hidden="true">PS</span>
        <strong>PaperStudio</strong>
        <span>·</span>
        <span className={failed ? 'pst-command-err' : 'pst-command-ok'}>
          {outcome == null ? '正在处理 / working…' : failed ? '处理未完成 / not completed' : '处理完成 / ready'}
        </span>
        {errorText ? <span className="pst-command-error" title={outcome?.text}>{errorText}</span> : null}
        <span className="pst-spacer" />
        <span style={{ fontSize: 10.5 }}>打开工作台 / Open workspace</span>
      </button>
    </div>
  )
}
