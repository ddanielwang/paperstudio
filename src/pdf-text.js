/**
 * PaperStudio PDF text extraction.
 *
 * A small, dependency-free PDF reader for reading-order text extraction:
 * object scan (including compressed object streams), Flate/ASCII filters,
 * page tree traversal, simple-font / Type0 font handling with ToUnicode CMaps,
 * and a content-stream tokenizer that recovers lines and words.
 *
 * It is deliberately conservative: when a page's fonts cannot be mapped it
 * reports a warning instead of emitting mojibake, so the UI can ask the reader
 * to paste the text instead.
 */

const LIGATURES = [
  ['\uFB00', 'ff'], ['\uFB01', 'fi'], ['\uFB02', 'fl'], ['\uFB03', 'ffi'],
  ['\uFB04', 'ffl'], ['\uFB05', 'ft'], ['\uFB06', 'st'],
]

const WIN_ANSI_HIGH = {
  0x80: '\u20AC', 0x82: '\u201A', 0x83: '\u0192', 0x84: '\u201E', 0x85: '\u2026',
  0x86: '\u2020', 0x87: '\u2021', 0x88: '\u02C6', 0x89: '\u2030', 0x8A: '\u0160',
  0x8B: '\u2039', 0x8C: '\u0152', 0x8E: '\u017D', 0x91: '\u2018', 0x92: '\u2019',
  0x93: '\u201C', 0x94: '\u201D', 0x95: '\u2022', 0x96: '\u2013', 0x97: '\u2014',
  0x98: '\u02DC', 0x99: '\u2122', 0x9A: '\u0161', 0x9B: '\u203A', 0x9C: '\u0153',
  0x9E: '\u017E', 0x9F: '\u0178',
}

const WHITESPACE = new Set([0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20])
const DELIMITER = new Set([0x28, 0x29, 0x3c, 0x3e, 0x5b, 0x5d, 0x7b, 0x7d, 0x2f, 0x25])

function latin1(bytes) {
  let out = ''
  const chunk = 0x2000
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)))
  }
  return out
}

function isPdf(bytes) {
  const head = latin1(bytes.subarray(0, Math.min(bytes.length, 1024)))
  return head.includes('%PDF-')
}

/* ------------------------------------------------------------------ objects */

function findStreamEnd(bytes, start) {
  const marker = 'endstream'
  const haystack = latin1(bytes.subarray(start, Math.min(bytes.length, start + 8 * 1024 * 1024)))
  const at = haystack.indexOf(marker)
  return at < 0 ? bytes.length : start + at
}

function scanObjects(bytes) {
  const map = new Map()
  const raw = latin1(bytes)
  const header = /(\d+)\s+(\d+)\s+obj\b/g
  let match
  while ((match = header.exec(raw)) !== null) {
    const num = Number(match[1])
    const bodyStart = match.index + match[0].length
    const probe = raw.slice(bodyStart, Math.min(raw.length, bodyStart + 512 * 1024))
    const boundary = /(?:\bendobj\b)|(?:\bstream\r?\n)/.exec(probe)
    if (boundary === null) {
      header.lastIndex = bodyStart
      continue
    }
    const kind = boundary[0].startsWith('stream') ? 'stream' : 'end'
    const dictEnd = bodyStart + boundary.index
    const dictText = raw.slice(bodyStart, dictEnd)
    let stream = null
    if (kind === 'stream') {
      let dataStart = bodyStart + boundary.index + boundary[0].length
      const lengthMatch = /\/Length\s+(\d+)\b(?!\s+\d+\s+R)/.exec(dictText)
      let dataEnd = -1
      if (lengthMatch !== null) {
        const declared = dataStart + Number(lengthMatch[1])
        const tail = latin1(bytes.subarray(declared, Math.min(bytes.length, declared + 16)))
        if (tail.includes('endstream')) dataEnd = declared
      }
      if (dataEnd < 0) dataEnd = findStreamEnd(bytes, dataStart)
      // strip one trailing EOL from the raw stream body
      stream = bytes.subarray(dataStart, Math.max(dataStart, dataEnd))
      const endPos = raw.indexOf('endobj', dataEnd)
      if (endPos > 0) header.lastIndex = endPos + 6
    } else {
      header.lastIndex = dictEnd + 1
    }
    map.set(num, { num, dictText, stream })
  }
  return map
}

/* ---------------------------------------------------------------- filters */

async function inflate(bytes) {
  const tryFormat = async (format) => {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format))
    const buffer = await new Response(stream).arrayBuffer()
    return new Uint8Array(buffer)
  }
  try {
    return await tryFormat('deflate')
  } catch {
    try {
      return await tryFormat('deflate-raw')
    } catch {
      return null
    }
  }
}

function asciiHexDecode(bytes) {
  const text = latin1(bytes).replace(/[^0-9a-fA-F>]/g, '')
  let hex = text.replace(/>/g, '')
  if (hex.length % 2 === 1) hex += '0'
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

function ascii85Decode(bytes) {
  const text = latin1(bytes).replace(/\s+/g, '')
  const end = text.indexOf('~>')
  const body = end >= 0 ? text.slice(0, end) : text
  const out = []
  let group = []
  for (const ch of body) {
    if (ch === 'z' && group.length === 0) { out.push(0, 0, 0, 0); continue }
    const code = ch.charCodeAt(0) - 33
    if (code < 0 || code > 84) continue
    group.push(code)
    if (group.length === 5) {
      let value = 0
      for (const digit of group) value = value * 85 + digit
      out.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255)
      group = []
    }
  }
  if (group.length > 0) {
    while (group.length < 5) group.push(84)
    let value = 0
    for (const digit of group) value = value * 85 + digit
    out.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255)
  }
  return new Uint8Array(out)
}

function filterNames(dict) {
  const filter = parseDictionaryValue(dict, 'Filter')
  if (filter === undefined) return []
  const values = Array.isArray(filter.value) ? filter.value : [filter.value]
  return values.filter(item => item && item.type === 'name').map(item => item.name)
}

async function decodeStream(object) {
  if (object.stream === null) return null
  let bytes = object.stream
  for (const filter of filterNames(object.dictText)) {
    if (filter === 'FlateDecode' || filter === 'Fl') {
      const next = await inflate(bytes)
      if (next === null) return null
      bytes = next
    } else if (filter === 'ASCIIHexDecode' || filter === 'AHx') {
      bytes = asciiHexDecode(bytes)
    } else if (filter === 'ASCII85Decode' || filter === 'A85') {
      bytes = ascii85Decode(bytes)
    } else if (filter === 'DCTDecode' || filter === 'JPXDecode' || filter === 'CCITTFaxDecode' || filter === 'JBIG2Decode') {
      return null
    } else {
      return null
    }
  }
  return bytes
}

/* -------------------------------------------------------------- pdf syntax */

function skipWhite(text, pos) {
  let i = pos
  while (i < text.length) {
    const code = text.charCodeAt(i)
    if (WHITESPACE.has(code)) { i++; continue }
    if (code === 0x25) {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++
      continue
    }
    break
  }
  return i
}

function parseName(text, pos) {
  let i = pos + 1
  let name = ''
  while (i < text.length) {
    const ch = text[i]
    if (WHITESPACE.has(ch.charCodeAt(0)) || DELIMITER.has(ch.charCodeAt(0))) break
    if (ch === '#' && /^[0-9a-fA-F]{2}$/.test(text.slice(i + 1, i + 3))) {
      name += String.fromCharCode(parseInt(text.slice(i + 1, i + 3), 16))
      i += 3
      continue
    }
    name += ch
    i++
  }
  return { value: { type: 'name', name }, pos: i }
}

function parseLiteralString(text, pos) {
  let i = pos + 1
  let depth = 1
  let out = ''
  while (i < text.length) {
    const ch = text[i]
    if (ch === '\\') {
      const next = text[i + 1]
      if (next === 'n') { out += '\n'; i += 2; continue }
      if (next === 'r') { out += '\r'; i += 2; continue }
      if (next === 't') { out += '\t'; i += 2; continue }
      if (next === 'b') { out += '\b'; i += 2; continue }
      if (next === 'f') { out += '\f'; i += 2; continue }
      if (next === '\n') { i += 2; continue }
      if (next === '\r') { i += text[i + 2] === '\n' ? 3 : 2; continue }
      if (next >= '0' && next <= '7') {
        let octal = ''
        let k = 1
        while (k <= 3 && text[i + k] >= '0' && text[i + k] <= '7') { octal += text[i + k]; k++ }
        out += String.fromCharCode(parseInt(octal, 8) & 0xff)
        i += 1 + octal.length
        continue
      }
      if (next !== undefined) { out += next; i += 2; continue }
      i++
      continue
    }
    if (ch === '(') { depth++; out += ch; i++; continue }
    if (ch === ')') {
      depth--
      i++
      if (depth === 0) break
      out += ch
      continue
    }
    out += ch
    i++
  }
  return { value: { type: 'string', bytes: stringBytes(out) }, pos: i }
}

function parseHexString(text, pos) {
  let i = pos + 1
  let hex = ''
  while (i < text.length && text[i] !== '>') {
    if (/[0-9a-fA-F]/.test(text[i])) hex += text[i]
    i++
  }
  if (hex.length % 2 === 1) hex += '0'
  const bytes = new Uint8Array(hex.length / 2)
  for (let j = 0; j < bytes.length; j++) bytes[j] = parseInt(hex.slice(j * 2, j * 2 + 2), 16)
  return { value: { type: 'string', bytes }, pos: i + 1 }
}

function stringBytes(text) {
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff
  return bytes
}

function parseValue(text, pos) {
  let i = skipWhite(text, pos)
  if (i >= text.length) return { value: { type: 'eof' }, pos: i }
  const ch = text[i]
  if (ch === '<') {
    if (text[i + 1] === '<') {
      const entries = new Map()
      i += 2
      for (;;) {
        i = skipWhite(text, i)
        if (i >= text.length) break
        if (text[i] === '>') break
        if (text[i] !== '/') break
        const named = parseName(text, i)
        i = skipWhite(text, named.pos)
        if (text[i] === '>' && text[i + 1] === '>') {
          entries.set(named.value.name, { type: 'null' })
          break
        }
        const value = parseValue(text, i)
        entries.set(named.value.name, value.value)
        i = value.pos
      }
      i += 2
      return { value: { type: 'dict', entries }, pos: i }
    }
    return parseHexString(text, i)
  }
  if (ch === '[') {
    const items = []
    i++
    for (;;) {
      i = skipWhite(text, i)
      if (i >= text.length || text[i] === ']') break
      const value = parseValue(text, i)
      items.push(value.value)
      i = value.pos
    }
    return { value: { type: 'array', items }, pos: i + 1 }
  }
  if (ch === '/') return parseName(text, i)
  if (ch === '(') return parseLiteralString(text, i)
  if (ch === ']' || ch === '>' || ch === '}' || ch === '{') return { value: { type: 'eof' }, pos: i + 1 }
  const numberMatch = /^[+-]?(?:\d+\.?\d*|\.\d+)/.exec(text.slice(i, i + 32))
  if (numberMatch !== null) {
    const num = Number(numberMatch[0])
    let after = skipWhite(text, i + numberMatch[0].length)
    const generation = /^(\d+)\s+R\b/.exec(text.slice(after, after + 24))
    if (generation !== null && Number.isInteger(num)) {
      return { value: { type: 'ref', num, gen: Number(generation[1]) }, pos: after + generation[0].length }
    }
    return { value: { type: 'number', value: num }, pos: i + numberMatch[0].length }
  }
  const keyword = /^[A-Za-z]+/.exec(text.slice(i, i + 16))
  if (keyword !== null) {
    const word = keyword[0]
    if (word === 'true' || word === 'false') return { value: { type: 'boolean', value: word === 'true' }, pos: i + word.length }
    if (word === 'null') return { value: { type: 'null' }, pos: i + 4 }
    return { value: { type: 'keyword', word }, pos: i + word.length }
  }
  return { value: { type: 'eof' }, pos: i + 1 }
}

function parseDictionaryValue(dictText, key) {
  const marker = new RegExp(`/${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9])`)
  const found = marker.exec(dictText)
  if (found === null) return undefined
  return parseValue(dictText, found.index + found[0].length)
}

function dictNumber(entries, key, fallback = 0) {
  const value = entries.get(key)
  return value && value.type === 'number' ? value.value : fallback
}

function dictName(entries, key) {
  const value = entries.get(key)
  return value && value.type === 'name' ? value.name : undefined
}

/* ------------------------------------------------------------ object streams */

async function expandObjectStreams(objects) {
  for (const object of [...objects.values()]) {
    const dict = parseValue(object.dictText, 0).value
    if (dict.type !== 'dict' || dictName(dict.entries, 'Type') !== 'ObjStm') continue
    const bytes = await decodeStream(object)
    if (bytes === null) continue
    const body = latin1(bytes)
    const count = dictNumber(dict.entries, 'N')
    const first = dictNumber(dict.entries, 'First')
    const numbers = []
    const offsets = []
    let i = 0
    for (let k = 0; k < count; k++) {
      i = skipWhite(body, i)
      const numMatch = /^(\d+)/.exec(body.slice(i, i + 24))
      if (numMatch === null) break
      i += numMatch[0].length
      i = skipWhite(body, i)
      const offMatch = /^(\d+)/.exec(body.slice(i, i + 24))
      if (offMatch === null) break
      i += offMatch[0].length
      numbers.push(Number(numMatch[1]))
      offsets.push(Number(offMatch[1]))
    }
    for (let k = 0; k < numbers.length; k++) {
      if (objects.has(numbers[k])) continue
      const start = first + offsets[k]
      const end = k + 1 < numbers.length ? first + offsets[k + 1] : body.length
      objects.set(numbers[k], { num: numbers[k], dictText: body.slice(start, end), stream: null })
    }
  }
}

/* ------------------------------------------------------------------- fonts */

function parseToUnicode(bytes) {
  const text = latin1(bytes)
  const map = new Map()
  const hexToInt = (hex) => parseInt(hex, 16)
  const utf16 = (hex) => {
    let out = ''
    for (let i = 0; i + 3 < hex.length + 1; i += 4) {
      const unit = parseInt(hex.slice(i, i + 4), 16)
      if (Number.isNaN(unit)) break
      out += String.fromCharCode(unit)
    }
    return out.length > 0 ? out : String.fromCharCode(parseInt(hex, 16))
  }
  const charBlocks = text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)
  for (const block of charBlocks) {
    const pairs = block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)
    for (const pair of pairs) map.set(hexToInt(pair[1]), utf16(pair[2]))
  }
  const rangeBlocks = text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)
  for (const block of rangeBlocks) {
    const ranges = block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<([0-9a-fA-F]+)>|\[([\s\S]*?)\])/g)
    for (const range of ranges) {
      const lo = hexToInt(range[1])
      const hi = hexToInt(range[2])
      if (range[4] !== undefined) {
        const base = range[4]
        const baseInt = parseInt(base, 16)
        const width = base.length
        for (let code = lo; code <= hi && code - lo < 65536; code++) {
          const next = (baseInt + (code - lo)).toString(16).padStart(width, '0')
          map.set(code, utf16(next))
        }
      } else if (range[5] !== undefined) {
        const list = [...range[5].matchAll(/<([0-9a-fA-F]+)>/g)].map(item => utf16(item[1]))
        for (let code = lo; code <= hi && code - lo < list.length; code++) map.set(code, list[code - lo])
      }
    }
  }
  return map
}

function simpleEncodingMap(encodingName, differences) {
  const table = new Map()
  if (encodingName === 'WinAnsiEncoding' || encodingName === undefined) {
    for (const [code, glyph] of Object.entries(WIN_ANSI_HIGH)) table.set(Number(code), glyph)
  }
  if (differences !== undefined) {
    let code = 0
    for (const item of differences) {
      if (item.type === 'number') { code = item.value; continue }
      if (item.type === 'name') {
        const glyph = item.name
        const mapped = glyphToUnicode(glyph)
        if (mapped !== null) table.set(code, mapped)
        code++
      }
    }
  }
  return table
}

function glyphToUnicode(name) {
  const short = name.split('.').slice(0, 2).join('.')
  if (/^[A-Za-z]$/.test(short)) return short
  const ligature = { fi: '\uFB01', fl: '\uFB02', ff: '\uFB00', ffi: '\uFB03', ffl: '\uFB04' }[short]
  if (ligature !== undefined) return ligature
  const word = /^([A-Za-z]+)(?:[A-Z]|$)/.exec(short)
  if (word !== null && word[1].length > 1) {
    // CM glyph names: 'alpha' -> α, 'Omega' -> Ω. Only the common Greek set.
    const greek = {
      alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η',
      theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omicron: 'ο',
      pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
      Gamma: 'Γ', Delta: 'Δ',Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ',
      Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    }
    if (greek[word[1]] !== undefined) return greek[word[1]]
  }
  if (/^(zero|one|two|three|four|five|six|seven|eight|nine)$/.test(short)) {
    return String('zero one two three four five six seven eight nine'.split(' ').indexOf(short))
  }
  return null
}

async function parseFont(object, objects, decodeCache) {
  const dict = parseValue(object.dictText, 0).value
  if (dict.type !== 'dict') return null
  const subtype = dictName(dict.entries, 'Subtype')
  const info = { byteLength: 1, map: null, identity: false }
  const unicodeRef = dict.entries.get('ToUnicode')
  if (unicodeRef !== undefined && unicodeRef.type === 'ref') {
    const target = objects.get(unicodeRef.num)
    if (target !== undefined) {
      if (!decodeCache.has(unicodeRef.num)) {
        decodeCache.set(unicodeRef.num, await decodeStream(target))
      }
      const bytes = decodeCache.get(unicodeRef.num)
      if (bytes !== null) info.map = parseToUnicode(bytes)
    }
  }
  if (subtype === 'Type0') {
    info.byteLength = 2
    info.identity = true
    const encoding = dict.entries.get('Encoding')
    if (encoding !== undefined) {
      const encodingName = encoding.type === 'name'
        ? encoding.name
        : (encoding.type === 'ref' && objects.get(encoding.num) !== undefined
          ? dictName(parseValue(objects.get(encoding.num).dictText, 0).value.entries, 'CMapName')
          : undefined)
      if (encodingName !== undefined && !/Identity/.test(encodingName) && info.map === null) {
        // A Unicode CMap without ToUnicode is unusable for reliable extraction.
        info.byteLength = /UCS|UTF16/.test(encodingName) ? 2 : 2
      }
    }
    if (info.map === null) {
      const descendants = dict.entries.get('DescendantFonts')
      if (descendants !== undefined && descendants.type === 'array') {
        const first = descendants.items[0]
        if (first !== undefined && first.type === 'ref') {
          const child = objects.get(first.num)
          if (child !== undefined) {
            const childDict = parseValue(child.dictText, 0).value
            if (childDict.type === 'dict') {
              const toUnicode = childDict.entries.get('ToUnicode')
              if (toUnicode !== undefined && toUnicode.type === 'ref') {
                const target = objects.get(toUnicode.num)
                if (target !== undefined) {
                  const bytes = await decodeStream(target)
                  if (bytes !== null) info.map = parseToUnicode(bytes)
                }
              }
            }
          }
        }
      }
    }
  } else {
    const encoding = dict.entries.get('Encoding')
    let encodingName
    let differences
    if (encoding !== undefined) {
      if (encoding.type === 'name') encodingName = encoding.name
      else if (encoding.type === 'dict') {
        encodingName = dictName(encoding.entries, 'BaseEncoding')
        const diff = encoding.entries.get('Differences')
        if (diff !== undefined && diff.type === 'array') differences = diff.items
      } else if (encoding.type === 'ref') {
        const target = objects.get(encoding.num)
        if (target !== undefined) {
          const encDict = parseValue(target.dictText, 0).value
          if (encDict.type === 'dict') {
            encodingName = dictName(encDict.entries, 'BaseEncoding')
            const diff = encDict.entries.get('Differences')
            if (diff !== undefined && diff.type === 'array') differences = diff.items
          }
        }
      }
    }
    const table = simpleEncodingMap(encodingName, differences)
    if (table.size > 0) {
      const existing = info.map === null ? new Map() : info.map
      for (const [code, value] of table) {
        if (!existing.has(code)) existing.set(code, value)
      }
      info.map = existing
    }
  }
  return info
}

function fontString(font, bytes) {
  let out = ''
  let unknown = 0
  if (font !== null && font.byteLength === 2) {
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1]
      if (font.map !== null && font.map.has(code)) out += font.map.get(code)
      else if (code === 0) continue
      else unknown++
    }
  } else {
    for (let i = 0; i < bytes.length; i++) {
      const code = bytes[i]
      if (font !== null && font.map !== null && font.map.has(code)) { out += font.map.get(code); continue }
      if (code === 0x09) { out += '\t'; continue }
      if (code === 0x0a || code === 0x0d) continue
      if (code < 0x20) continue
      if (code < 0x7f) { out += String.fromCharCode(code); continue }
      if (WIN_ANSI_HIGH[code] !== undefined) { out += WIN_ANSI_HIGH[code]; continue }
      if (code >= 0xa0) out += String.fromCharCode(code)
      else unknown++
    }
  }
  return { text: out, unknown }
}

/* --------------------------------------------------------- content streams */

function tokenizeContent(bytes) {
  const text = latin1(bytes)
  const tokens = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (WHITESPACE.has(ch.charCodeAt(0))) { i++; continue }
    if (ch === '%') {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++
      continue
    }
    if (ch === '(') {
      const parsed = parseLiteralString(text, i)
      tokens.push({ type: 'string', bytes: parsed.value.bytes })
      i = parsed.pos
      continue
    }
    if (ch === '<' && text[i + 1] !== '<') {
      const parsed = parseHexString(text, i)
      tokens.push({ type: 'string', bytes: parsed.value.bytes })
      i = parsed.pos
      continue
    }
    if (ch === '<' && text[i + 1] === '<') { i += 2; continue }
    if (ch === '>' && text[i + 1] === '>') { i += 2; continue }
    if (ch === '[' || ch === ']') { tokens.push({ type: ch }); i++; continue }
    if (ch === '/') {
      const named = parseName(text, i)
      tokens.push({ type: 'name', name: named.value.name })
      i = named.pos
      continue
    }
    if (ch === '"' || ch === "'") {
      tokens.push({ type: 'operator', op: ch })
      i++
      continue
    }
    const number = /^[+-]?(?:\d+\.?\d*|\.\d+)/.exec(text.slice(i, i + 32))
    if (number !== null) {
      tokens.push({ type: 'number', value: Number(number[0]) })
      i += number[0].length
      continue
    }
    const word = /^[A-Za-z*'"]+/.exec(text.slice(i, i + 24))
    if (word !== null) {
      tokens.push({ type: 'operator', op: word[0] })
      i += word[0].length
      continue
    }
    i++
  }
  return tokens
}

function multiply(m, n) {
  return [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4],
    m[4] * n[1] + m[5] * n[3] + n[5],
  ]
}

function extractPageText(content, fonts) {
  const tokens = tokenizeContent(content)
  const out = []
  const stack = []
  let font = null
  let fontSize = 10
  let lineMatrix = [1, 0, 0, 1, 0, 0]
  let leading = 0
  let lastX = null
  let lastY = null
  let unknown = 0
  let unknownChars = 0
  let breakPending = false

  const emit = (piece) => {
    if (piece.length === 0) return
    if (breakPending && out.length > 0) {
      out.push('\n')
      breakPending = false
    }
    out.push(piece)
  }

  const positionOf = () => ({ x: lineMatrix[4], y: lineMatrix[5] })

  const showText = (bytes) => {
    const decoded = fontString(font, bytes)
    unknown += decoded.unknown
    if (decoded.text.length === 0) return
    const { x, y } = positionOf()
    if (lastY !== null && Math.abs(y - lastY) > fontSize * 0.5) {
      if (out.length > 0 && out[out.length - 1] !== '\n') out.push('\n')
    } else if (lastX !== null && x - lastX > fontSize * 3 && out.length > 0) {
      const tail = out[out.length - 1]
      if (tail !== '\n' && !/\s$/.test(tail)) out.push(' ')
    }
    emit(decoded.text)
    lastX = x
    lastY = y
    unknownChars += decoded.text.length
  }

  const setLineMatrix = (next) => {
    lineMatrix = next
    breakPending = false
  }

  for (const token of tokens) {
    if (token.type !== 'operator') { stack.push(token); continue }
    const op = token.op
    if (op === 'BT') {
      setLineMatrix([1, 0, 0, 1, 0, 0])
      if (out.length > 0 && out[out.length - 1] !== '\n') out.push('\n')
    } else if (op === 'ET') {
      if (out.length > 0 && out[out.length - 1] !== '\n') out.push('\n')
    } else if (op === 'Tf') {
      const sizeToken = stack[stack.length - 1]
      const nameToken = stack[stack.length - 2]
      if (sizeToken !== undefined && sizeToken.type === 'number') fontSize = Math.abs(sizeToken.value) || 10
      if (nameToken !== undefined && nameToken.type === 'name') font = fonts.get(nameToken.name) ?? null
    } else if (op === 'TL') {
      const token2 = stack[stack.length - 1]
      if (token2 !== undefined && token2.type === 'number') leading = token2.value
    } else if (op === 'Td' || op === 'TD') {
      const numbers = stack.filter(item => item.type === 'number')
      if (numbers.length >= 2) {
        const tx = numbers[numbers.length - 2].value
        const ty = numbers[numbers.length - 1].value
        if (op === 'TD') leading = -ty
        lineMatrix = multiply([1, 0, 0, 1, tx, ty], lineMatrix)
        breakPending = true
      }
    } else if (op === 'Tm') {
      const numbers = stack.filter(item => item.type === 'number')
      if (numbers.length >= 6) {
        lineMatrix = numbers.slice(-6).map(item => item.value)
        breakPending = true
      }
    } else if (op === 'T*') {
      lineMatrix = multiply([1, 0, 0, 1, 0, -leading], lineMatrix)
      breakPending = true
    } else if (op === 'Tj') {
      const string = stack[stack.length - 1]
      if (string !== undefined && string.type === 'string') showText(string.bytes)
    } else if (op === "'") {
      lineMatrix = multiply([1, 0, 0, 1, 0, -leading], lineMatrix)
      breakPending = true
      const string = stack[stack.length - 1]
      if (string !== undefined && string.type === 'string') showText(string.bytes)
    } else if (op === '"') {
      lineMatrix = multiply([1, 0, 0, 1, 0, -leading], lineMatrix)
      breakPending = true
      const string = stack[stack.length - 1]
      if (string !== undefined && string.type === 'string') showText(string.bytes)
    } else if (op === 'TJ') {
      // operands are collected between [ and ]; array items arrive as tokens
      const start = stack.findIndex(item => item.type === '[')
      const items = start >= 0 ? stack.slice(start + 1) : stack
      for (const item of items) {
        if (item.type === 'string') showText(item.bytes)
        else if (item.type === 'number' && item.value <= -180) emit(' ')
      }
    }
    stack.length = 0
  }

  return { text: out.join(''), unknown, unknownChars }
}

/* ---------------------------------------------------------------- page tree */

function collectPages(objects) {
  const pages = []
  const visited = new Set()
  const walk = (num) => {
    if (visited.has(num)) return
    visited.add(num)
    const object = objects.get(num)
    if (object === undefined) return
    const dict = parseValue(object.dictText, 0).value
    if (dict.type !== 'dict') return
    const type = dictName(dict.entries, 'Type')
    if (type === 'Page') { pages.push({ num, dict }); return }
    const kids = dict.entries.get('Kids')
    if (kids !== undefined && kids.type === 'array') {
      for (const kid of kids.items) if (kid.type === 'ref') walk(kid.num)
    }
  }
  for (const object of objects.values()) {
    const dict = parseValue(object.dictText, 0).value
    if (dict.type === 'dict' && dictName(dict.entries, 'Type') === 'Pages' && dict.entries.get('Parent') === undefined) {
      walk(object.num)
    }
  }
  if (pages.length === 0) {
    for (const object of [...objects.values()].sort((a, b) => a.num - b.num)) {
      const dict = parseValue(object.dictText, 0).value
      if (dict.type === 'dict' && dictName(dict.entries, 'Type') === 'Page') pages.push({ num: object.num, dict })
    }
  }
  return pages
}

async function pageContent(dict, objects, decodeCache) {
  const contents = dict.entries.get('Contents')
  const refs = []
  if (contents !== undefined) {
    if (contents.type === 'ref') refs.push(contents.num)
    else if (contents.type === 'array') {
      for (const item of contents.items) if (item.type === 'ref') refs.push(item.num)
    }
  }
  const chunks = []
  for (const num of refs) {
    const object = objects.get(num)
    if (object === undefined) continue
    if (!decodeCache.has(num)) decodeCache.set(num, await decodeStream(object))
    const bytes = decodeCache.get(num)
    if (bytes !== null && bytes !== undefined) chunks.push(bytes)
  }
  if (chunks.length === 0) return new Uint8Array(0)
  let total = 0
  for (const chunk of chunks) total += chunk.length + 1
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
    merged[offset++] = 0x0a
  }
  return merged
}

async function pageFonts(dict, objects, decodeCache) {
  const fonts = new Map()
  const resources = dict.entries.get('Resources')
  let resourceDict
  if (resources !== undefined) {
    if (resources.type === 'dict') resourceDict = resources
    else if (resources.type === 'ref') {
      const object = objects.get(resources.num)
      if (object !== undefined) resourceDict = parseValue(object.dictText, 0).value
    }
  }
  if (resourceDict === undefined || resourceDict.type !== 'dict') return fonts
  const fontRef = resourceDict.entries.get('Font')
  let fontDict
  if (fontRef !== undefined) {
    if (fontRef.type === 'dict') fontDict = fontRef
    else if (fontRef.type === 'ref') {
      const object = objects.get(fontRef.num)
      if (object !== undefined) fontDict = parseValue(object.dictText, 0).value
    }
  }
  if (fontDict === undefined || fontDict.type !== 'dict') return fonts
  for (const [name, ref] of fontDict.entries) {
    if (ref.type !== 'ref') continue
    const object = objects.get(ref.num)
    if (object === undefined) continue
    if (!decodeCache.has(`font:${ref.num}`)) {
      decodeCache.set(`font:${ref.num}`, await parseFont(object, objects, decodeCache))
    }
    const parsed = decodeCache.get(`font:${ref.num}`)
    if (parsed !== null && parsed !== undefined) fonts.set(name, parsed)
  }
  return fonts
}

/* -------------------------------------------------------------------- main */

function tidy(text) {
  let out = text.replace(/\r\n?/g, '\n')
  out = out.replace(/\u0000/g, '')
  out = out.replace(/[\u00AD]/g, '')
  for (const [from, to] of LIGATURES) out = out.split(from).join(to)
  out = out.replace(/[ \t\u00a0]+/g, ' ')
  out = out.replace(/ +\n/g, '\n')
  out = out.replace(/\n{3,}/g, '\n\n')
  out = out.replace(/[ \t]{2,}/g, ' ')
  return out.trim()
}

export async function extractPdfText(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (!isPdf(bytes)) return { text: '', pages: 0, unknownRatio: 1, warnings: ['NOT_A_PDF'] }
  const objects = scanObjects(bytes)
  if (objects.size === 0) return { text: '', pages: 0, unknownRatio: 1, warnings: ['NO_OBJECTS'] }
  await expandObjectStreams(objects)
  const pages = collectPages(objects)
  const decodeCache = new Map()
  const pageTexts = []
  let unknown = 0
  let chars = 0
  const warnings = new Set()
  for (const page of pages) {
    const content = await pageContent(page.dict, objects, decodeCache)
    if (content.length === 0) { pageTexts.push(''); continue }
    const fonts = await pageFonts(page.dict, objects, decodeCache)
    const extracted = extractPageText(content, fonts)
    unknown += extracted.unknown
    chars += extracted.unknownChars
    pageTexts.push(extracted.text)
  }
  const text = tidy(pageTexts.filter(part => part.trim().length > 0).join('\n\n'))
  const unknownRatio = chars === 0 ? 0 : unknown / chars
  const words = (text.match(/[A-Za-z]{3,}/g) ?? []).length
  if (unknownRatio > 0.08) warnings.add('UNMAPPED_GLYPHS')
  if (text.length < 200 || words < 30) warnings.add('LOW_TEXT')
  if (/[\ufffd\u0001-\u0008]/.test(text)) warnings.add('CONTROL_CHARS')
  return { text, pages: pages.length, unknownRatio, words, warnings: [...warnings] }
}
