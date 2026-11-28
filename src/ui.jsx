import * as React from 'react'
import { createPortal } from 'react-dom'
import katex from 'katex'

export function MathPart({ latex, display = false }) {
  const html = React.useMemo(() => {
    try {
      return katex.renderToString(String(latex), {
        displayMode: display,
        throwOnError: false,
        output: 'mathml',
        strict: 'ignore',
        trust: false,
        errorColor: 'var(--dsw-alias-state-error-primary)',
      })
    } catch {
      return null
    }
  }, [latex, display])
  if (html === null) return <code className="pst-math-error">{`$${String(latex)}$`}</code>
  if (display) return <div className="pst-display" dangerouslySetInnerHTML={{ __html: html }} />
  return <span className="pst-math" dangerouslySetInnerHTML={{ __html: html }} />
}

export function InlineText({ text }) {
  return <InlinePieces text={text} />
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|(?<!\\)\$[^$\n]+\$|(?<!\\)\*[^*\n]+\*)/g

function InlinePieces({ text }) {
  const value = String(text ?? '')
  const pieces = []
  let last = 0
  let match
  INLINE_PATTERN.lastIndex = 0
  while ((match = INLINE_PATTERN.exec(value)) !== null) {
    if (match.index > last) pieces.push({ type: 'text', value: value.slice(last, match.index) })
    const token = match[0]
    if (token.startsWith('**') || token.startsWith('__')) pieces.push({ type: 'strong', value: token.slice(2, -2) })
    else if (token.startsWith('`')) pieces.push({ type: 'code', value: token.slice(1, -1) })
    else if (token.startsWith('$')) pieces.push({ type: 'math', value: token.slice(1, -1) })
    else pieces.push({ type: 'em', value: token.slice(1, -1) })
    last = match.index + token.length
  }
  if (last < value.length) pieces.push({ type: 'text', value: value.slice(last) })
  return (
    <>
      {pieces.map((piece, index) => {
        if (piece.type === 'strong') return <strong key={index}>{piece.value}</strong>
        if (piece.type === 'em') return <em key={index}>{piece.value}</em>
        if (piece.type === 'code') return <code key={index}>{piece.value}</code>
        if (piece.type === 'math') return <MathPart key={index} latex={piece.value} />
        return <React.Fragment key={index}>{piece.value.replace(/\\\$/g, '$')}</React.Fragment>
      })}
    </>
  )
}

function splitDisplayMath(text) {
  const source = String(text ?? '')
  const parts = []
  const pattern = /\$\$([\s\S]*?)\$\$/g
  let last = 0
  let match
  while ((match = pattern.exec(source)) !== null) {
    if (match.index > last) parts.push({ type: 'text', value: source.slice(last, match.index) })
    parts.push({ type: 'math', value: match[1].trim() })
    last = match.index + match[0].length
  }
  if (last < source.length) parts.push({ type: 'text', value: source.slice(last) })
  return parts.length === 0 ? [{ type: 'text', value: source }] : parts
}

const HEADING = /^(#{1,4})\s+(.*)$/
const BULLET = /^[-*•]\s+(.*)$/
const ORDERED = /^(\d+)[.)]\s+(.*)$/
const QUOTE = /^>\s?(.*)$/
const FENCE = /^```/

function parseBlocks(lines) {
  const blocks = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    if (line.trim().length === 0) { index++; continue }
    const fence = FENCE.exec(line.trim())
    if (fence !== null) {
      const code = []
      index++
      while (index < lines.length && !FENCE.test(lines[index].trim())) { code.push(lines[index]); index++ }
      index++
      blocks.push({ type: 'code', text: code.join('\n') })
      continue
    }
    const heading = HEADING.exec(line)
    if (heading !== null) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] })
      index++
      continue
    }
    if (line.trim().startsWith('|') && index + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[index + 1])) {
      const rows = []
      while (index < lines.length && lines[index].trim().startsWith('|')) { rows.push(lines[index]); index++ }
      blocks.push({ type: 'table', rows })
      continue
    }
    if (BULLET.test(line)) {
      const items = []
      while (index < lines.length && BULLET.test(lines[index])) {
        items.push(BULLET.exec(lines[index])[1])
        index++
      }
      blocks.push({ type: 'ul', items })
      continue
    }
    if (ORDERED.test(line)) {
      const items = []
      while (index < lines.length && ORDERED.test(lines[index])) {
        items.push(ORDERED.exec(lines[index])[2])
        index++
      }
      blocks.push({ type: 'ol', items })
      continue
    }
    if (QUOTE.test(line)) {
      const items = []
      while (index < lines.length && QUOTE.test(lines[index])) {
        items.push(QUOTE.exec(lines[index])[1])
        index++
      }
      blocks.push({ type: 'quote', items })
      continue
    }
    const paragraph = []
    while (
      index < lines.length && lines[index].trim().length > 0 &&
      !HEADING.test(lines[index]) && !BULLET.test(lines[index]) && !ORDERED.test(lines[index]) &&
      !QUOTE.test(lines[index]) && !FENCE.test(lines[index].trim()) &&
      !lines[index].trim().startsWith('|')
    ) {
      paragraph.push(lines[index])
      index++
    }
    if (paragraph.length > 0) blocks.push({ type: 'p', lines: paragraph })
    else index++
  }
  return blocks
}

function TableBlock({ rows }) {
  const cells = rows.map(row => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()))
  const header = cells[0] ?? []
  const body = cells.slice(2)
  return (
    <table>
      <thead><tr>{header.map((cell, index) => <th key={index}><InlinePieces text={cell} /></th>)}</tr></thead>
      <tbody>
        {body.map((row, rowIndex) => (
          <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><InlinePieces text={cell} /></td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

export function Markdown({ text, className = '' }) {
  const parts = splitDisplayMath(text)
  return (
    <div className={`pst-md ${className}`.trim()}>
      {parts.map((part, partIndex) => {
        if (part.type === 'math') return <MathPart key={partIndex} latex={part.value} display />
        const blocks = parseBlocks(part.value.split('\n'))
        return blocks.map((block, blockIndex) => {
          const key = `${partIndex}-${blockIndex}`
          if (block.type === 'heading') {
            const Tag = `h${Math.min(block.level, 4)}`
            return <Tag key={key}><InlinePieces text={block.text} /></Tag>
          }
          if (block.type === 'ul') return <ul key={key}>{block.items.map((item, i) => <li key={i}><InlinePieces text={item} /></li>)}</ul>
          if (block.type === 'ol') return <ol key={key}>{block.items.map((item, i) => <li key={i}><InlinePieces text={item} /></li>)}</ol>
          if (block.type === 'quote') return <blockquote key={key}>{block.items.map((item, i) => <div key={i}><InlinePieces text={item} /></div>)}</blockquote>
          if (block.type === 'code') return <pre key={key}><code>{block.text}</code></pre>
          if (block.type === 'table') return <TableBlock key={key} rows={block.rows} />
          return <p key={key}>{block.lines.map((line, i) => <React.Fragment key={i}><InlinePieces text={line} />{i < block.lines.length - 1 ? ' ' : null}</React.Fragment>)}</p>
        })
      })}
    </div>
  )
}

const ICON_PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  spark: 'M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3z',
  translate: 'M4 5h9M8.5 5v-.5A2.5 2.5 0 0 0 6 2M4 8c2.5 3 6 4.5 9 4.5M9 20l4.5-11L18 20M10.7 16h5.6',
  summarize: 'M4 6h16M4 11h11M4 16h7M4 20h4',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.8.6-1.2 1.3-1.3 2.1h-4.4c-.1-.8-.5-1.5-1.3-2.1A6 6 0 0 1 12 3z',
  tag: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11l9 9-7 7-9-9V5.5zM7.5 8h.01',
  quiz: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h4',
  evidence: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5L21 21M8 11h6M8 8.5h4',
  note: 'M5 3h9l5 5v13H5zM14 3v5h5M8 12h8M8 16h5',
  download: 'M12 3v12M7.5 10.5L12 15l4.5-4.5M4 19h16',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4l11-11-4-4L4 16v4zM14 5l4 4',
  trash: 'M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13M10 11v5M14 11v5',
  copy: 'M8 8h11v12H8zM5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  check: 'M4 12.5l5 5L20 6.5',
  chevronDown: 'M6 9l6 6 6-6',
  chevronRight: 'M9 6l6 6-6 6',
  lock: 'M6 11h12v10H6zM9 11V8a3 3 0 0 1 6 0v3',
  upload: 'M12 16V4M7.5 8.5L12 4l4.5 4.5M4 20h16',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  refresh: 'M20 11a8 8 0 1 0-2.3 6.7M20 5v6h-6',
  send: 'M4 12l16-8-6 16-3-6-7-2z',
  stop: 'M7 7h10v10H7z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16zM4 18.5A2.5 2.5 0 0 1 6.5 16H20',
  shield: 'M12 3l8 3v6c0 4.5-3.4 7.6-8 9-4.6-1.4-8-4.5-8-9V6l8-3zM8.5 12l2.5 2.5 4.5-4.5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  math: 'M17 4H7l6 8-6 8h10M17 4v3M17 20v-3',
  fill: 'M3 21h18M7 17l7-11 3 2-7 11H7zM13 8l3 2',
}

export function Icon({ name, size = 15, strokeWidth = 1.7 }) {
  const path = ICON_PATHS[name]
  if (path === undefined) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export function Spin({ size = 13 }) {
  return <span className="pst-spin" style={{ width: size, height: size }} aria-hidden="true" />
}

export function useEscape(active, handler) {
  React.useEffect(() => {
    if (!active) return undefined
    const listener = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        handler()
      }
    }
    window.addEventListener('keydown', listener, true)
    return () => window.removeEventListener('keydown', listener, true)
  }, [active, handler])
}

export function Dialog({ title, description, onClose, children, footer, labelledBy = 'pst-dialog-title', escape = true }) {
  const panelRef = React.useRef(null)
  useEscape(escape, onClose)
  React.useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const previous = document.activeElement
    const target = panel.querySelector('input, textarea, select, button:not(.pst-close), [tabindex]:not([tabindex="-1"])')
    target?.focus?.()
    const onKey = (event) => {
      if (event.key !== 'Tab') return
      const focusables = [...panel.querySelectorAll('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')]
        .filter(node => !node.disabled && node.offsetParent !== null)
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    panel.addEventListener('keydown', onKey)
    return () => {
      panel.removeEventListener('keydown', onKey)
      if (previous !== null && previous !== document.body && typeof previous.focus === 'function' && document.contains(previous)) {
        previous.focus()
      }
    }
  }, [])
  return createPortal(
    <div className="pst-root">
      <div className="pst-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
        <div className="pst-dialog" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
          <div className="pst-dialog-head">
            <div>
              <h3 id={labelledBy}>{title}</h3>
              {description ? <p>{description}</p> : null}
            </div>
            <button type="button" className="pst-close pst-focusable" onClick={onClose} aria-label="关闭 / Close">
              <Icon name="close" size={15} />
            </button>
          </div>
          <div className="pst-dialog-body">{children}</div>
          {footer ? <div className="pst-dialog-foot">{footer}</div> : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
