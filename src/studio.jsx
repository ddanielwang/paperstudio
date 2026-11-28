import * as React from 'react'
import { extractPdfText } from './pdf-text.js'
import { SAMPLE_PAPER, SAMPLE_TITLE, SAMPLE_PASSAGE } from './sample.js'

export const STORAGE_KEY = 'paperstudio.workspace.v1'
const MAX_CARDS = 40
const MAX_NOTES = 200
const MAX_GLOSSARY = 400
const MAX_PAPER_INPUT = 200000
const HOST_WINDOW_CHARS = 90000
const MAX_TARGET = 12000
const REQUEST_TIMEOUT_MS = 300000

export const MODE_META = {
  translate: { label: '精准翻译', en: 'Translation', icon: 'translate', desc: '中文学术译文 · 术语对照' },
  summarize: { label: '段落总结', en: 'Summarize', icon: 'summarize', desc: '论点 · 逻辑 · 全文作用' },
  eli5: { label: '通俗直觉解释', en: 'ELI5 / Intuition', icon: 'bulb', desc: '日常类比 · 第一性原理' },
  terms: { label: '专有名词拆解', en: 'Term Explainer', icon: 'tag', desc: '概念、缩写与符号含义' },
  quiz: { label: '生成检测练习题', en: 'Comprehension Quiz', icon: 'quiz', desc: '2–3 题 · 答案先隐藏' },
  evidence: { label: '原文依据', en: 'Evidence', icon: 'evidence', desc: '逐字引用 · 结论判断' },
  custom: { label: '自定义提问', en: 'Custom Ask', icon: 'send', desc: '针对段落或整篇论文' },
}

const BUSY_LABELS = {
  anchor: '正在通读全文，生成核心档案…',
  translate: '正在翻译并整理术语对照…',
  summarize: '正在提炼论点与逻辑结构…',
  eli5: '正在把行话翻译成直觉…',
  terms: '正在拆解专有名词与符号…',
  quiz: '正在设计理解检测题…',
  custom: '正在结合全文回答你的问题…',
  evidence: '正在整篇论文中检索原文依据…',
  glossary: '正在增量抽取术语与符号…',
  pdf: '正在解析 PDF 文本…',
}

const DEFAULT_DRAFT = { passage: '', scope: 'passage', synced: [] }

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

function nowLabel(timestamp) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function hashString(text) {
  let hash = 5381
  const value = String(text)
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) + hash + value.charCodeAt(i)) | 0
  return Math.abs(hash).toString(36)
}

function countWords(text) {
  const value = String(text ?? '')
  const latin = (value.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length
  const cjk = (value.match(/[\u4e00-\u9fff]/g) ?? []).length
  return latin + cjk
}

function titleFromText(text) {
  const lines = String(text ?? '').split('\n').map(line => line.trim()).filter(Boolean)
  for (const line of lines.slice(0, 24)) {
    if (line.length >= 6 && line.length <= 180 && /[A-Za-z\u4e00-\u9fff]/.test(line)) {
      return line.replace(/\s+/g, ' ')
    }
  }
  return '未命名论文 / Untitled paper'
}

function snippet(text, max = 42) {
  const value = String(text ?? '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' [公式] ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function emptyWorkspace() {
  return { version: 1, paper: null, glossary: [], notes: [], cards: [], draft: { ...DEFAULT_DRAFT } }
}

function normalizeWorkspace(raw) {
  const base = emptyWorkspace()
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return base
  const workspace = {
    version: 1,
    paper: raw.paper && typeof raw.paper === 'object' && typeof raw.paper.text === 'string'
      ? {
        id: String(raw.paper.id ?? uid()),
        title: String(raw.paper.title ?? '未命名论文 / Untitled paper'),
        text: String(raw.paper.text ?? ''),
        source: String(raw.paper.source ?? 'paste'),
        pages: Number.isFinite(Number(raw.paper.pages)) ? Number(raw.paper.pages) : 0,
        addedAt: Number(raw.paper.addedAt) || Date.now(),
        anchor: raw.paper.anchor && typeof raw.paper.anchor === 'object' ? raw.paper.anchor : null,
        anchorStale: raw.paper.anchorStale === true,
        anchorAt: Number(raw.paper.anchorAt) || 0,
        anchorModel: typeof raw.paper.anchorModel === 'string' ? raw.paper.anchorModel : '',
      }
      : null,
    glossary: Array.isArray(raw.glossary) ? raw.glossary.filter(entry => entry && typeof entry === 'object').slice(0, MAX_GLOSSARY) : [],
    notes: Array.isArray(raw.notes) ? raw.notes.filter(note => note && typeof note === 'object').slice(0, MAX_NOTES) : [],
    cards: Array.isArray(raw.cards) ? raw.cards.filter(card => card && typeof card === 'object').slice(0, MAX_CARDS) : [],
    draft: {
      passage: typeof raw.draft?.passage === 'string' ? raw.draft.passage : '',
      scope: raw.draft?.scope === 'paper' ? 'paper' : 'passage',
      synced: Array.isArray(raw.draft?.synced) ? raw.draft.synced.filter(item => typeof item === 'string').slice(0, 60) : [],
    },
  }
  return workspace
}

function loadWorkspace() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return emptyWorkspace()
    return normalizeWorkspace(JSON.parse(raw))
  } catch {
    return emptyWorkspace()
  }
}

function persistWorkspace(workspace) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
    return true
  } catch {
    return false
  }
}

export function normalizeQuote(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/\u00ad/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/-\s*\n\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/* ---------------------------------------------------------------- markdown */

function glossaryMarkdownRow(entry) {
  const symbol = entry.symbolLatex ? `$${entry.symbolLatex}$` : ''
  const term = [symbol, entry.termEn].filter(Boolean).join(' ') || '—'
  const escapeCell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
  return `| ${escapeCell(term)} | ${escapeCell(entry.meaningZh)} | ${escapeCell(entry.roleZh)} | ${escapeCell(entry.firstContextZh)} |`
}

export function cardMarkdown(card) {
  const payload = card.payload ?? {}
  const lines = []
  const heading = MODE_META[card.mode]?.label ?? '解析'
  lines.push(`## ${heading}（${MODE_META[card.mode]?.en ?? card.mode}）`)
  lines.push('')
  if (card.target) {
    lines.push('> 原文片段 / Source passage:')
    card.target.split('\n').forEach(line => lines.push(`> ${line}`))
    lines.push('')
  }
  if (card.mode === 'translate') {
    lines.push('### 中文译文 / Translation')
    lines.push('')
    lines.push(payload.translation ?? '')
    if (Array.isArray(payload.termPairs) && payload.termPairs.length > 0) {
      lines.push('')
      lines.push('### 术语对照 / Terminology')
      lines.push('')
      lines.push('| English | 中文 |')
      lines.push('| --- | --- |')
      payload.termPairs.forEach(pair => lines.push(`| ${pair.en} | ${pair.zh} |`))
    }
    if (payload.notes) {
      lines.push('')
      lines.push(`**译注 / Translator's note**：${payload.notes}`)
    }
  } else if (card.mode === 'summarize') {
    lines.push(`**核心论点 / Core claim**：${payload.coreClaim ?? ''}`)
    if (Array.isArray(payload.structure) && payload.structure.length > 0) {
      lines.push('')
      lines.push('### 逻辑结构 / Structure')
      lines.push('')
      payload.structure.forEach(item => lines.push(`- **${item.labelZh || '步骤'}**：${item.pointZh}`))
    }
    if (payload.roleInPaper) {
      lines.push('')
      lines.push(`**在全文中的作用 / Role in paper**：${payload.roleInPaper}`)
    }
    if (payload.keySentenceEn) {
      lines.push('')
      lines.push(`**代表句 / Key sentence**：> ${payload.keySentenceEn}`)
    }
  } else if (card.mode === 'eli5') {
    lines.push(`**一句话直觉 / One sentence**：${payload.oneSentence ?? ''}`)
    if (payload.analogy) {
      lines.push('')
      lines.push(`**日常类比 / Analogy**：${payload.analogy}`)
    }
    if (Array.isArray(payload.walkthrough) && payload.walkthrough.length > 0) {
      lines.push('')
      lines.push('### 分层理解 / Walkthrough')
      lines.push('')
      payload.walkthrough.forEach((step, index) => lines.push(`${index + 1}. **${step.titleZh || '第 ' + (index + 1) + ' 层'}**：${step.textZh}`))
    }
    if (payload.whyItWorks) {
      lines.push('')
      lines.push(`**为什么成立 / Why it works**：${payload.whyItWorks}`)
    }
    if (payload.caveat) {
      lines.push('')
      lines.push(`**边界 / Caveat**：${payload.caveat}`)
    }
  } else if (card.mode === 'terms') {
    lines.push('| 术语 / Term | 中文含义 | 在本文中的作用 |')
    lines.push('| --- | --- | --- |')
    ;(payload.terms ?? []).forEach((term) => {
      const name = [term.termEn, term.expansion ? `(${term.expansion})` : ''].filter(Boolean).join(' ')
      lines.push(`| ${String(name).replace(/\|/g, '\\|')} | ${String(term.meaningZh ?? '').replace(/\|/g, '\\|')} | ${String(term.roleZh ?? '').replace(/\|/g, '\\|')} |`)
    })
  } else if (card.mode === 'quiz') {
    ;(payload.questions ?? []).forEach((question, index) => {
      lines.push(`### 第 ${index + 1} 题 · ${question.kind}`)
      lines.push('')
      lines.push(question.question)
      lines.push('')
      question.options.forEach((option, optionIndex) => {
        lines.push(`- ${String.fromCharCode(65 + optionIndex)}. ${option}${optionIndex === question.answerIndex ? ' ✅' : ''}`)
      })
      lines.push('')
      lines.push(`**解析**：${question.explanation}`)
      lines.push('')
    })
  } else if (card.mode === 'evidence') {
    lines.push(`**结论 / Verdict**：${payload.verdictZh ?? payload.verdict ?? ''}`)
    lines.push('')
    if (Array.isArray(payload.quotes) && payload.quotes.length > 0) {
      lines.push('### 原文依据 / Verbatim quotes')
      lines.push('')
      payload.quotes.forEach((quote, index) => {
        const place = [quote.section, quote.locationZh].filter(Boolean).join(' · ')
        lines.push(`> ${quote.quote}`)
        lines.push('')
        lines.push(`— ${place || '原文 / paper'}${quote.verified ? '（已逐字核对 / verified）' : '（未能在原文中逐字核对 / unverified）'}`)
        lines.push('')
      })
    }
    lines.push(`**中文解读 / Reading**：${payload.readingZh ?? ''}`)
    if (payload.limitZh) {
      lines.push('')
      lines.push(`**边界 / Limits**：${payload.limitZh}`)
    }
    if (payload.verificationNote) {
      lines.push('')
      lines.push(`**核对提示 / Verification**：${payload.verificationNote}`)
    }
  } else if (card.mode === 'custom') {
    lines.push(payload.answer ?? '')
    if (Array.isArray(payload.support) && payload.support.length > 0) {
      lines.push('')
      lines.push('### 原文支持 / Support')
      lines.push('')
      payload.support.forEach((item) => {
        lines.push(`> ${item.quote}`)
        if (item.hint) lines.push(`— ${item.hint}`)
        lines.push('')
      })
    }
    if (Array.isArray(payload.followups) && payload.followups.length > 0) {
      lines.push('')
      lines.push('### 可以继续追问 / Follow-ups')
      lines.push('')
      payload.followups.forEach(question => lines.push(`- ${question}`))
    }
  }
  if (card.question) {
    lines.unshift(`> 问题 / Question: ${card.question}`)
    lines.unshift('')
  }
  lines.push('')
  lines.push(`*PaperStudio · ${MODE_META[card.mode]?.en ?? card.mode} · ${nowLabel(card.createdAt)}${card.model ? ` · ${card.model}` : ''}*`)
  return lines.join('\n')
}

export function exportMarkdown(workspace) {
  const paper = workspace.paper
  const anchor = paper?.anchor ?? null
  const lines = []
  const title = paper?.title ?? '未命名论文'
  lines.push(`# ${title} — PaperStudio 精读笔记`)
  lines.push('')
  const meta = [
    `导出时间 / Exported: ${new Date().toLocaleString('zh-CN')}`,
    paper ? `原文长度: ${paper.text.length.toLocaleString()} 字符 · 约 ${countWords(paper.text).toLocaleString()} 词` : '',
    paper?.source ? `来源: ${paper.source === 'pdf' ? 'PDF 提取' : paper.source === 'sample' ? '示例论文' : '粘贴文本'}` : '',
  ].filter(Boolean)
  meta.forEach(item => lines.push(`> ${item}`))
  lines.push('')

  lines.push('## 全文核心档案 / Full-Paper Anchor')
  lines.push('')
  if (anchor === null) {
    lines.push('_尚未生成核心档案。_')
  } else {
    if (anchor.coreQuestion) {
      lines.push(`**核心问题 / Core question**：${anchor.coreQuestion}`)
      lines.push('')
    }
    if (Array.isArray(anchor.methodLine) && anchor.methodLine.length > 0) {
      lines.push('**方法主线 / Method line**')
      lines.push('')
      anchor.methodLine.forEach((step, index) => lines.push(`${index + 1}. ${step}`))
      lines.push('')
    }
    if (Array.isArray(anchor.premises) && anchor.premises.length > 0) {
      lines.push('**关键前置设定 / Premises**')
      lines.push('')
      anchor.premises.forEach(premise => lines.push(`- ${premise}`))
      lines.push('')
    }
    if (anchor.contribution) {
      lines.push(`**核心贡献 / Contribution**：${anchor.contribution}`)
      lines.push('')
    }
    if (Array.isArray(anchor.keyTerms) && anchor.keyTerms.length > 0) {
      lines.push('**关键术语 / Key terms**：' + anchor.keyTerms.map(term => `${term.termEn}（${term.meaningZh}）`).join('；'))
      lines.push('')
    }
  }

  lines.push('## 术语与符号追踪 / Glossary & Notation')
  lines.push('')
  if (workspace.glossary.length === 0) {
    lines.push('_暂无条目。_')
  } else {
    lines.push('| 符号 / 英文原词 | 中文含义 | 说明 | 首次出现语境 |')
    lines.push('| --- | --- | --- | --- |')
    workspace.glossary.forEach(entry => lines.push(glossaryMarkdownRow(entry)))
  }
  lines.push('')

  lines.push('## 精读笔记 / Research Notes')
  lines.push('')
  if (workspace.notes.length === 0) {
    lines.push('_暂无笔记。_')
  } else {
    workspace.notes.forEach((note) => {
      lines.push(`### ${note.title}`)
      lines.push('')
      const tags = Array.isArray(note.tags) ? note.tags : []
      const info = [note.section ? `章节: ${note.section}` : '', tags.length > 0 ? `标签: ${tags.join('、')}` : '', note.updatedAt ? `更新: ${nowLabel(note.updatedAt)}` : ''].filter(Boolean)
      if (info.length > 0) lines.push(`> ${info.join(' · ')}`)
      lines.push('')
      lines.push(note.body)
      lines.push('')
    })
  }
  lines.push('---')
  lines.push('')
  lines.push('由 PaperStudio（全能科研论文精读助手）生成 / Generated by PaperStudio')
  return lines.join('\n')
}

/* --------------------------------------------------------------- utilities */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

function fileNameFor(workspace) {
  const base = String(workspace.paper?.title ?? 'paperstudio')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '-')
    .slice(0, 60)
  const date = new Date()
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `${base || 'paperstudio'}-notes-${stamp}.md`
}

function entryKey(entry) {
  if (entry.symbolLatex) return `sym:${String(entry.symbolLatex).trim()}`
  return `term:${String(entry.termEn ?? '').trim().toLowerCase()}`
}

function mergeGlossary(prev, items) {
  const next = [...prev]
  let added = 0
  for (const item of items) {
    if (item === null || typeof item !== 'object') continue
    const entry = {
      symbolLatex: String(item.symbolLatex ?? '').replace(/^\$+|\$+$/g, '').trim(),
      termEn: String(item.termEn ?? '').trim(),
      expansion: String(item.expansion ?? '').trim(),
      meaningZh: String(item.meaningZh ?? '').trim(),
      roleZh: String(item.roleZh ?? '').trim(),
      firstContextZh: String(item.firstContextZh ?? '').trim(),
    }
    if (entry.termEn.length === 0 && entry.symbolLatex.length === 0) continue
    if (entry.termEn.length === 0) entry.termEn = entry.symbolLatex
    const key = entryKey(entry)
    const index = next.findIndex(existing => entryKey(existing) === key)
    if (index >= 0) {
      const merged = { ...next[index] }
      for (const field of ['meaningZh', 'roleZh', 'firstContextZh', 'expansion']) {
        if (!merged[field] && entry[field]) merged[field] = entry[field]
      }
      next[index] = merged
    } else {
      next.push({ ...entry, id: uid(), addedBy: 'auto', createdAt: Date.now() })
      added++
    }
  }
  return { next: next.slice(0, MAX_GLOSSARY), added }
}

function contextSnapshot(workspace) {
  return {
    anchor: Boolean(workspace.paper?.anchor),
    anchorStale: workspace.paper?.anchorStale === true,
    glossary: Array.isArray(workspace.glossary) ? workspace.glossary.length : 0,
    paperChars: typeof workspace.paper?.text === 'string' ? workspace.paper.text.length : 0,
  }
}

function detectSymbol(termEn) {
  const candidate = String(termEn ?? '').replace(/^\$+|\$+$/g, '').trim()
  if (/^[A-Za-z\\][A-Za-z0-9_{}^\\]*$/.test(candidate) && (candidate.length <= 4 || /[\\_{}^]/.test(candidate))) return candidate
  return ''
}

/* ------------------------------------------------------------------- hook */

export function useStudio(sessionId, runCommand) {
  const [workspace, setWorkspace] = React.useState(loadWorkspace)
  const [tab, setTab] = React.useState('analysis')
  const [busy, setBusy] = React.useState(null)
  const [syncing, setSyncing] = React.useState(false)
  const [notice, setNotice] = React.useState(null)
  const [paperOpen, setPaperOpen] = React.useState(true)
  const [paperEditing, setPaperEditing] = React.useState(false)
  const [evidenceQuery, setEvidenceQuery] = React.useState('')
  const [customQuestion, setCustomQuestion] = React.useState('')
  const [noteEditor, setNoteEditor] = React.useState(null)
  const [quiz, setQuiz] = React.useState({})
  const [storageFailed, setStorageFailed] = React.useState(false)
  const [confirmState, setConfirmState] = React.useState(null)
  const confirmResolveRef = React.useRef(null)

  const workspaceRef = React.useRef(workspace)
  workspaceRef.current = workspace
  const seqRef = React.useRef(0)
  const abortRef = React.useRef(null)
  const syncAbortRef = React.useRef(null)
  const pdfAbortRef = React.useRef(null)

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const ok = persistWorkspace(workspace)
      setStorageFailed(!ok)
    }, 320)
    return () => window.clearTimeout(timer)
  }, [workspace])

  React.useEffect(() => () => {
    seqRef.current += 1
    abortRef.current?.abort()
    syncAbortRef.current?.abort()
    persistWorkspace(workspaceRef.current)
  }, [])

  const passage = workspace.draft.passage
  const scope = workspace.draft.scope
  const paper = workspace.paper
  const anchor = paper?.anchor ?? null

  const setPassage = React.useCallback((value) => {
    setWorkspace(prev => ({ ...prev, draft: { ...prev.draft, passage: value } }))
  }, [])

  const setScope = React.useCallback((value) => {
    setWorkspace(prev => ({ ...prev, draft: { ...prev.draft, scope: value === 'paper' ? 'paper' : 'passage' } }))
  }, [])

  const cancel = React.useCallback(() => {
    seqRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    pdfAbortRef.current?.abort()
    pdfAbortRef.current = null
    syncAbortRef.current?.abort()
    syncAbortRef.current = null
    setBusy(null)
    setSyncing(false)
    setNotice({ kind: 'info', text: '已取消当前请求。 / Request cancelled.' })
  }, [])

  async function request(payload, { kind, info }) {
    const seq = seqRef.current + 1
    seqRef.current = seq
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy({ kind, label: BUSY_LABELS[kind] ?? '处理中…' })
    setNotice({ kind: 'info', text: info ?? `${BUSY_LABELS[kind] ?? '处理中…'} 深度推理通常需要 1–3 分钟。` })
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort(new Error('timeout'))
    }, REQUEST_TIMEOUT_MS)
    try {
      const result = await runCommand(sessionId, payload, controller.signal)
      if (seqRef.current !== seq) return { ok: false, stale: true }
      return { ok: true, result }
    } catch (error) {
      if (seqRef.current !== seq) return { ok: false, stale: true }
      const cancelled = controller.signal.aborted && !timedOut
      const message = timedOut
        ? '请求超时（5 分钟）。请缩短段落或重试。 / Timed out after 5 minutes.'
        : cancelled
          ? '已取消。 / Cancelled.'
          : error instanceof Error ? error.message : String(error)
      setNotice({ kind: cancelled ? 'info' : 'error', text: message })
      return { ok: false, cancelled, error }
    } finally {
      window.clearTimeout(timeout)
      if (seqRef.current === seq) {
        abortRef.current = null
        setBusy(null)
      }
    }
  }

  function hasContent() {
    const current = workspaceRef.current
    return current.paper !== null || current.glossary.length > 0 || current.notes.length > 0 || current.cards.length > 0
  }

  const askConfirm = React.useCallback((request) => new Promise((resolve) => {
    confirmResolveRef.current = resolve
    setConfirmState({
      title: request.title,
      description: request.description ?? '',
      body: request.body ?? '',
      confirmLabel: request.confirmLabel ?? '确认',
    })
  }), [])

  const answerConfirm = React.useCallback((value) => {
    const resolve = confirmResolveRef.current
    confirmResolveRef.current = null
    setConfirmState(null)
    if (typeof resolve === 'function') resolve(value)
  }, [])

  const confirmReplace = React.useCallback(async (what) => {
    if (!hasContent()) return true
    return askConfirm({
      title: `载入${what}并替换当前论文？`,
      description: '载入会替换当前论文、术语表、解析卡片与笔记本。建议先导出 Markdown；此操作不可撤销。',
      body: '替换前请确认已导出需要的笔记。术语表、解析卡片与笔记本会随论文一起清空。',
      confirmLabel: '确认替换',
    })
  }, [askConfirm])

  const buildAnchor = React.useCallback(async (targetPaper, { force = false } = {}) => {
    if (!targetPaper || !targetPaper.text.trim()) return
    if (targetPaper.anchor && !force) return
    const result = await request(
      { action: 'anchor', paperText: targetPaper.text },
      { kind: 'anchor', info: '正在通读全文：提取核心问题、方法主线与关键前置设定，生成后会锁定为后续所有提问的固定上下文。' },
    )
    if (!result.ok) return
    const data = result.result.data
    const nextAnchor = data?.anchor
    if (!nextAnchor || typeof nextAnchor.coreQuestion !== 'string') {
      setNotice({ kind: 'error', text: '模型没有返回可用的全文核心档案，请点击“提取/更新核心档案”重试。' })
      return
    }
    setWorkspace(prev => {
      if (prev.paper === null || prev.paper.id !== targetPaper.id) return prev
      return {
        ...prev,
        paper: { ...prev.paper, anchor: nextAnchor, anchorStale: false, anchorAt: Date.now(), anchorModel: result.result.model ?? '' },
      }
    })
    setNotice({ kind: 'success', text: '全文核心档案已生成并锁定。后续每个局部提问都会同时携带它、目标段落与术语表。' })
  }, [runCommand, sessionId])

  const loadPaper = React.useCallback(({ title, text, source, pages = 0 }) => {
    const content = String(text ?? '').trim()
    if (content.length === 0) {
      setNotice({ kind: 'error', text: '论文全文为空，请粘贴文本或上传可提取文字的 PDF。' })
      return null
    }
    if (content.length > MAX_PAPER_INPUT) {
      setNotice({ kind: 'error', text: `全文长度 ${content.length.toLocaleString()} 字符，超过 ${MAX_PAPER_INPUT.toLocaleString()} 字符上限。请分段处理或精简。` })
      return null
    }
    const nextPaper = {
      id: uid(),
      title: String(title || titleFromText(content)),
      text: content,
      source,
      pages,
      addedAt: Date.now(),
      anchor: null,
      anchorStale: false,
      anchorAt: 0,
      anchorModel: '',
    }
    seqRef.current += 1
    abortRef.current?.abort()
    setWorkspace(prev => ({
      ...emptyWorkspace(),
      paper: nextPaper,
      draft: { ...DEFAULT_DRAFT, passage: source === 'sample' ? prev.draft?.passage ?? '' : '' },
    }))
    setNoteEditor(null)
    setPaperEditing(false)
    setPaperOpen(true)
    setQuiz({})
    setEvidenceQuery('')
    setTab('analysis')
    void buildAnchor(nextPaper)
    return nextPaper
  }, [buildAnchor])

  const updatePaperText = React.useCallback((text, title) => {
    const content = String(text ?? '').trim()
    if (content.length === 0) {
      setNotice({ kind: 'error', text: '全文不能为空。' })
      return
    }
    const current = workspaceRef.current.paper
    if (current === null) return
    const nextPaper = { ...current, text: content, title: title || current.title, anchorStale: true }
    setWorkspace(prev => ({ ...prev, paper: nextPaper, draft: { ...prev.draft, synced: [] } }))
    setPaperEditing(false)
    setNotice({ kind: 'info', text: '全文已更新，正在用新全文重建核心档案；重建完成前旧档案会标记为“待更新”。' })
    void buildAnchor(nextPaper, { force: true })
  }, [buildAnchor])

  const loadSample = React.useCallback(async () => {
    if (!(await confirmReplace('示例论文'))) return
    const nextPaper = {
      id: uid(),
      title: SAMPLE_TITLE,
      text: SAMPLE_PAPER,
      source: 'sample',
      pages: 0,
      addedAt: Date.now(),
      anchor: null,
      anchorStale: false,
      anchorAt: 0,
      anchorModel: '',
    }
    seqRef.current += 1
    abortRef.current?.abort()
    setWorkspace({
      ...emptyWorkspace(),
      paper: nextPaper,
      draft: { ...DEFAULT_DRAFT, passage: SAMPLE_PASSAGE },
    })
    setPaperEditing(false)
    setPaperOpen(true)
    setQuiz({})
    setEvidenceQuery('')
    setCustomQuestion('')
    setTab('analysis')
    void buildAnchor(nextPaper)
  }, [buildAnchor])

  const importPdf = React.useCallback(async (file) => {
    if (!file) return
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setNotice({ kind: 'error', text: '请选择 PDF 文件 / Please choose a PDF file.' })
      return
    }
    if (file.size > 60 * 1024 * 1024) {
      setNotice({ kind: 'error', text: '文件超过 60 MB，请改用粘贴全文。 / The file exceeds 60 MB; paste the text instead.' })
      return
    }
    if (!(await confirmReplace('新的 PDF'))) return
    const controller = new AbortController()
    pdfAbortRef.current = controller
    setBusy({ kind: 'pdf', label: BUSY_LABELS.pdf })
    setNotice({ kind: 'info', text: `正在解析「${file.name}」并提取文本，扫描件可能无法提取。可随时取消。 / Extracting text from the PDF…` })
    try {
      const buffer = await file.arrayBuffer()
      if (controller.signal.aborted) return
      const result = await extractPdfText(new Uint8Array(buffer))
      if (controller.signal.aborted) return
      const text = result.text.trim()
      pdfAbortRef.current = null
      setBusy(null)
      if (text.length < 120) {
        setNotice({
          kind: 'error',
          text: `未能从这份 PDF 提取到足够的文本（可能是扫描件，或字体无法映射为 Unicode）。请在下方的“粘贴全文”里把论文文本粘进来。 / Could not extract enough text; paste the paper text instead.`,
        })
        setPaperEditing(true)
        setPaperOpen(true)
        return
      }
      loadPaper({ title: file.name.replace(/\.pdf$/i, ''), text, source: 'pdf', pages: result.pages })
      if (result.warnings.includes('UNMAPPED_GLYPHS')) {
        setNotice({ kind: 'info', text: `已提取 ${text.length.toLocaleString()} 字符（${result.pages} 页），但检测到部分字体无法映射，请检查全文是否完整；必要时改为粘贴全文。` })
      } else {
        setNotice({ kind: 'success', text: `已提取 ${text.length.toLocaleString()} 字符（${result.pages} 页），正在自动生成全文核心档案…` })
      }
    } catch (error) {
      if (controller.signal.aborted) {
        setNotice({ kind: 'info', text: '已取消 PDF 导入，当前论文没有改变。' })
        return
      }
      setNotice({ kind: 'error', text: `PDF 解析失败：${error instanceof Error ? error.message : String(error)}。请点击“粘贴全文”。` })
    } finally {
      if (pdfAbortRef.current === controller) {
        pdfAbortRef.current = null
        setBusy(null)
      }
    }
  }, [loadPaper])

  const mergeIntoGlossary = React.useCallback((items, { silent = false } = {}) => {
    if (!Array.isArray(items) || items.length === 0) return 0
    const prepared = items.map(item => ({ ...item, symbolLatex: item.symbolLatex ?? detectSymbol(item.termEn) }))
    const added = mergeGlossary(workspaceRef.current.glossary, prepared).added
    if (added === 0) return 0
    setWorkspace(prev => ({ ...prev, glossary: mergeGlossary(prev.glossary, prepared).next }))
    if (!silent) setNotice({ kind: 'success', text: `术语表新增 ${added} 条记录。` })
    return added
  }, [])

  const syncGlossary = React.useCallback(async ({ auto = false, target = null } = {}) => {
    const text = String(target ?? workspaceRef.current.draft.passage ?? '').trim()
    if (text.length === 0) {
      if (!auto) setNotice({ kind: 'error', text: '请先粘贴正在精读的段落，再同步术语。' })
      return
    }
    if (syncAbortRef.current !== null) return
    const hash = hashString(text)
    if (auto && workspaceRef.current.draft.synced.includes(hash)) return
    const controller = new AbortController()
    syncAbortRef.current = controller
    const timeout = window.setTimeout(() => controller.abort(new Error('timeout')), REQUEST_TIMEOUT_MS)
    if (!auto) setBusy({ kind: 'glossary', label: BUSY_LABELS.glossary })
    setSyncing(true)
    try {
      const current = workspaceRef.current
      const response = await runCommand(sessionId, {
        action: 'glossary',
        target: text,
        anchor: current.paper?.anchor ?? null,
        glossary: current.glossary,
      }, controller.signal)
      if (controller.signal.aborted) return
      const items = Array.isArray(response?.data?.items) ? response.data.items : []
      const prepared = items.map(item => ({ ...item, symbolLatex: item.symbolLatex ?? detectSymbol(item.termEn) }))
      const added = mergeGlossary(workspaceRef.current.glossary, prepared).added
      setWorkspace(prev => ({
        ...prev,
        glossary: mergeGlossary(prev.glossary, prepared).next,
        draft: { ...prev.draft, synced: [...prev.draft.synced.filter(item => item !== hash), hash].slice(-60) },
      }))
      if (!auto) setNotice({ kind: 'success', text: items.length === 0 ? '本段没有新的符号或术语需要记录。' : `已增量同步 ${items.length} 条，其中新增 ${added} 条。` })
      else if (added > 0) setNotice({ kind: 'success', text: `术语表已自动更新：新增 ${added} 条符号/术语。` })
    } catch (error) {
      if (controller.signal.aborted) {
        if (!auto) setNotice({ kind: 'info', text: '已取消术语同步。' })
      } else if (!auto) {
        setNotice({ kind: 'error', text: `术语同步失败：${error instanceof Error ? error.message : String(error)}` })
      }
    } finally {
      window.clearTimeout(timeout)
      if (syncAbortRef.current === controller) syncAbortRef.current = null
      setSyncing(false)
      if (!auto) setBusy(null)
    }
  }, [runCommand, sessionId])

  const afterAnalyze = React.useCallback((target, mode, items) => {
    if (mode === 'terms' && Array.isArray(items) && items.length > 0) {
      mergeIntoGlossary(items, { silent: true })
    }
    void syncGlossary({ auto: true, target })
  }, [mergeIntoGlossary, syncGlossary])

  const runAction = React.useCallback(async (mode) => {
    if (abortRef.current !== null) {
      setNotice({ kind: 'info', text: '上一个请求还在进行；请等待完成或点“取消”。' })
      return
    }
    const current = workspaceRef.current
    const target = current.draft.passage.trim()
    if (target.length === 0) {
      setNotice({ kind: 'error', text: '请先粘贴正在精读的局部段落或公式。' })
      return
    }
    if (target.length > MAX_TARGET) {
      setNotice({ kind: 'error', text: `段落超过 ${MAX_TARGET.toLocaleString()} 字符，请拆成更小的片段。` })
      return
    }
    const meta = MODE_META[mode]
    const result = await request({
      action: 'analyze',
      mode,
      target,
      anchor: current.paper?.anchor ?? null,
      glossary: current.glossary,
    }, {
      kind: mode,
      info: current.paper?.anchor
        ? `${BUSY_LABELS[mode]} 已同时带上全文核心档案与术语表。 / Running with the full-paper anchor and glossary.`
        : `${BUSY_LABELS[mode]} 注意：全文核心档案尚未生成，本次只携带目标段落与术语表。 / No anchor yet; using the passage and glossary only.`,
    })
    if (!result.ok) return
    const payload = result.result.data
    if (payload === null || typeof payload !== 'object') {
      setNotice({ kind: 'error', text: '模型返回的数据不完整，请重试。' })
      return
    }
    const card = {
      id: uid(),
      mode,
      title: `${meta.label} · ${snippet(target)}`,
      target,
      payload,
      createdAt: Date.now(),
      model: result.result.model ?? '',
      question: '',
      context: contextSnapshot(current),
    }
    setWorkspace(prev => ({ ...prev, cards: [card, ...prev.cards].slice(0, MAX_CARDS) }))
    setTab('analysis')
    afterAnalyze(target, mode, payload.terms)
    if (mode !== 'quiz') {
      setNotice({ kind: 'success', text: `${meta.label} 已生成，并保存到“解析与循证”。/ ${meta.en} is ready.` })
    } else {
      setNotice({ kind: 'success', text: '练习题已生成。先作答，再展开解析。 / Answer first, then reveal the explanation.' })
    }
  }, [afterAnalyze, request])

  const ask = React.useCallback(async () => {
    if (abortRef.current !== null) {
      setNotice({ kind: 'info', text: '上一个请求还在进行；请等待完成或点“取消”。' })
      return
    }
    const question = customQuestion.trim()
    if (question.length === 0) {
      setNotice({ kind: 'error', text: '请先输入你的问题。 / Type a question first.' })
      return
    }
    const current = workspaceRef.current
    if (scope === 'paper' && (current.paper === null || current.paper.text.trim().length === 0)) {
      setNotice({ kind: 'error', text: '尚未载入论文全文，无法针对整篇论文提问。请先载入论文。' })
      return
    }
    const target = current.draft.passage.trim() || '(读者没有提供局部段落，请仅依据全文、核心档案与术语表回答。)'
    const result = await request({
      action: 'analyze',
      mode: 'custom',
      target,
      question,
      scope,
      anchor: current.paper?.anchor ?? null,
      glossary: current.glossary,
      paperText: scope === 'paper' ? current.paper.text : '',
    }, { kind: 'custom', info: scope === 'paper' ? '正在通读整篇论文回答你的问题…' : '正在结合当前段落、全文核心档案与术语表回答…' })
    if (!result.ok) return
    const payload = result.result.data
    const card = {
      id: uid(),
      mode: 'custom',
      title: `自定义提问 · ${snippet(question)}`,
      target: current.draft.passage.trim(),
      question,
      scope,
      payload,
      createdAt: Date.now(),
      model: result.result.model ?? '',
      context: contextSnapshot(current),
    }
    setWorkspace(prev => ({ ...prev, cards: [card, ...prev.cards].slice(0, MAX_CARDS) }))
    setTab('analysis')
    setCustomQuestion('')
    setNotice({ kind: 'success', text: '回答已生成。可编辑后存入笔记本。 / The answer is ready.' })
  }, [customQuestion, request, scope])

  const findEvidence = React.useCallback(async (claimOverride) => {
    if (abortRef.current !== null) {
      setNotice({ kind: 'info', text: '上一个请求还在进行；请等待完成或点“取消”。' })
      return
    }
    const claim = String(claimOverride ?? evidenceQuery).trim()
    if (claim.length === 0) {
      setNotice({ kind: 'error', text: '请先输入要核对的主张，例如“找到支持方法 A 比基线收敛更快的原文”。' })
      return
    }
    const current = workspaceRef.current
    if (current.paper === null || current.paper.text.trim().length === 0) {
      setNotice({ kind: 'error', text: '寻找原文依据需要论文全文：请先上传 PDF 或粘贴全文。' })
      return
    }
    const result = await request({
      action: 'evidence',
      claim,
      paperText: current.paper.text,
      anchor: current.paper.anchor,
      glossary: current.glossary,
    }, { kind: 'evidence', info: '正在整篇论文中检索并逐字核对原文引用…' })
    if (!result.ok) return
    const evidence = result.result.data?.evidence
    if (!evidence || typeof evidence !== 'object') {
      setNotice({ kind: 'error', text: '模型没有返回可用的依据结果，请重试。' })
      return
    }
    const card = {
      id: uid(),
      mode: 'evidence',
      title: `原文依据 · ${snippet(claim, 34)}`,
      target: '',
      question: claim,
      payload: evidence,
      createdAt: Date.now(),
      model: result.result.model ?? '',
      context: contextSnapshot(current),
    }
    setWorkspace(prev => ({ ...prev, cards: [card, ...prev.cards].slice(0, MAX_CARDS) }))
    setTab('analysis')
    setEvidenceQuery('')
    const tone = evidence.verdict === 'supported' ? 'success' : evidence.verdict === 'partial' ? 'info' : 'info'
    setNotice({ kind: tone, text: `结论：${evidence.verdictZh}。${evidence.verificationNote || ''}` })
  }, [evidenceQuery, request])

  const deleteCard = React.useCallback(async (id) => {
    const confirmed = await askConfirm({
      title: '删除这条解析卡片？',
      description: '卡片里的内容会被移除；如果已加入笔记，笔记不受影响。',
      body: '删除后无法恢复。需要保留时，请先用“编辑并加入笔记”归档。',
      confirmLabel: '确认删除',
    })
    if (!confirmed) return
    setWorkspace(prev => ({ ...prev, cards: prev.cards.filter(card => card.id !== id) }))
  }, [askConfirm])

  const copyCard = React.useCallback(async (card) => {
    const ok = await copyText(cardMarkdown(card))
    setNotice(ok ? { kind: 'success', text: '已复制为 Markdown。 / Copied as Markdown.' } : { kind: 'error', text: '复制失败，请手动选择文本。' })
  }, [])

  const saveGlossaryEntry = React.useCallback((entry) => {
    setWorkspace(prev => {
      if (entry.id) {
        return { ...prev, glossary: prev.glossary.map(item => (item.id === entry.id ? { ...item, ...entry, updatedAt: Date.now() } : item)) }
      }
      return {
        ...prev,
        glossary: [...prev.glossary, {
          ...entry,
          id: uid(),
          addedBy: 'manual',
          createdAt: Date.now(),
        }].slice(0, MAX_GLOSSARY),
      }
    })
  }, [])

  const deleteGlossaryEntry = React.useCallback(async (id) => {
    const confirmed = await askConfirm({
      title: '删除这条术语/符号记录？',
      description: '之后可以通过“增量同步”重新抽取，但手动补充的说明不会自动恢复。',
      body: '删除后无法撤销。',
      confirmLabel: '确认删除',
    })
    if (!confirmed) return
    setWorkspace(prev => ({ ...prev, glossary: prev.glossary.filter(entry => entry.id !== id) }))
  }, [askConfirm])

  const openNoteEditor = React.useCallback((seed) => {
    setNoteEditor({
      id: seed.id ?? '',
      title: seed.title ?? '',
      section: seed.section ?? '',
      tags: Array.isArray(seed.tags) ? seed.tags.join(', ') : (seed.tags ?? ''),
      body: seed.body ?? '',
      sourceCardId: seed.sourceCardId ?? '',
    })
  }, [])

  const closeNoteEditor = React.useCallback(() => setNoteEditor(null), [])

  const saveNoteEditor = React.useCallback((draft) => {
    const title = draft.title.trim() || '未命名笔记'
    const tags = String(draft.tags ?? '').split(/[,，、]/).map(tag => tag.trim()).filter(Boolean).slice(0, 10)
    const body = draft.body.trim()
    if (body.length === 0) {
      setNotice({ kind: 'error', text: '笔记正文不能为空。' })
      return false
    }
    setWorkspace(prev => {
      const existing = draft.id ? prev.notes.find(note => note.id === draft.id) : null
      if (existing) {
        return {
          ...prev,
          notes: prev.notes.map(note => note.id === existing.id
            ? { ...note, title, section: draft.section.trim(), tags, body, updatedAt: Date.now() }
            : note),
        }
      }
      const note = {
        id: uid(),
        title,
        section: draft.section.trim(),
        tags,
        body,
        sourceCardId: draft.sourceCardId ?? '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      return { ...prev, notes: [note, ...prev.notes].slice(0, MAX_NOTES) }
    })
    setNoteEditor(null)
    setTab('notebook')
    setNotice({ kind: 'success', text: '已加入结构化笔记本。 / Saved to the research notebook.' })
    return true
  }, [])

  const deleteNote = React.useCallback(async (id) => {
    const confirmed = await askConfirm({
      title: '删除这条笔记？',
      description: '删除后无法恢复；如需保留，请先导出 Markdown。',
      body: '这条笔记会被永久移除。',
      confirmLabel: '确认删除',
    })
    if (!confirmed) return
    setWorkspace(prev => ({ ...prev, notes: prev.notes.filter(note => note.id !== id) }))
  }, [askConfirm])

  const exportNotes = React.useCallback(async () => {
    const current = workspaceRef.current
    if (current.paper === null && current.notes.length === 0 && current.glossary.length === 0) {
      setNotice({ kind: 'info', text: '还没有可导出的笔记或术语。 / Nothing to export yet.' })
      return
    }
    const markdown = exportMarkdown(current)
    downloadText(fileNameFor(current), markdown)
    const copied = await copyText(markdown)
    setNotice({
      kind: 'success',
      text: copied
        ? `已导出 Markdown 并复制到剪贴板（${current.notes.length} 条笔记、${current.glossary.length} 条术语）。`
        : '已导出 Markdown 文件。 / Markdown file exported.',
    })
  }, [])

  const setQuizState = React.useCallback((key, patch) => {
    setQuiz(prev => ({ ...prev, [key]: { ...(prev[key] ?? {}), ...patch } }))
  }, [])

  return {
    workspace,
    paper,
    anchor,
    glossary: workspace.glossary,
    notes: workspace.notes,
    cards: workspace.cards,
    passage,
    scope,
    setPassage,
    setScope,
    tab,
    setTab,
    busy,
    syncing,
    notice,
    setNotice,
    paperOpen,
    setPaperOpen,
    paperEditing,
    setPaperEditing,
    evidenceQuery,
    setEvidenceQuery,
    customQuestion,
    setCustomQuestion,
    noteEditor,
    openNoteEditor,
    closeNoteEditor,
    saveNoteEditor,
    quiz,
    setQuizState,
    confirmState,
    answerConfirm,
    askConfirm,
    storageFailed,
    actions: {
      cancel,
      loadSample,
      loadPaper,
      updatePaperText,
      importPdf,
      buildAnchor,
      runAction,
      ask,
      findEvidence,
      syncGlossary,
      deleteCard,
      copyCard,
      mergeIntoGlossary,
      saveGlossaryEntry,
      deleteGlossaryEntry,
      deleteNote,
      exportNotes,
      confirmReplace,
    },
  }
}
