import * as React from 'react'
import { PaperStudioDock, PaperStudioCommandRow } from './views.jsx'

const COMMAND_NAME = 'paperstudio'

function abortable(promise, signal) {
  if (signal === undefined || signal === null) return promise
  if (signal.aborted) return Promise.reject(signal.reason instanceof Error ? signal.reason : new Error('aborted'))
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort)
      reject(signal.reason instanceof Error ? signal.reason : new Error('aborted'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      (value) => { signal.removeEventListener('abort', onAbort); resolve(value) },
      (error) => { signal.removeEventListener('abort', onAbort); reject(error) },
    )
  })
}

function safeParseJson(text) {
  let candidate = String(text ?? '').trim()
  const fence = /```(?:json)?\s*([\s\S]*?)```/iu.exec(candidate)
  if (fence !== null) candidate = fence[1].trim()
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start >= 0 && end > start) candidate = candidate.slice(start, end + 1)
  return JSON.parse(candidate)
}

export const inject = ['slots', 'remote', 'remote.commands']

export function apply(ctx) {
  async function runCommand(sessionId, payload, signal) {
    const line = `/${COMMAND_NAME} ${JSON.stringify(payload)}`
    let response
    try {
      // The generated Remote method returns RemoteResult<CommandExecution>; the
      // shipped transport owns cancellation, so the UI signal races locally.
      response = await abortable(ctx.remote.commands.execute(sessionId, line, [], signal), signal)
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : String(error))
    }
    if (response === null || typeof response !== 'object' || response.ok !== true) {
      const failure = response?.error
      throw new Error(failure?.message || failure?.code || 'PaperStudio 请求失败。 / PaperStudio request failed.')
    }
    const execution = response.value
    if (execution === undefined || execution === null) {
      throw new Error('PaperStudio Host 命令不可用，请确认插件已启用并重启会话。 / The PaperStudio Host command is unavailable.')
    }
    const result = execution.result
    if (result === undefined || result.kind !== 'success') {
      throw new Error(result?.text || 'PaperStudio 请求失败。 / PaperStudio request failed.')
    }
    let parsed
    try {
      parsed = safeParseJson(result.text)
    } catch {
      throw new Error('PaperStudio 返回了无法读取的数据。 / PaperStudio returned unreadable data.')
    }
    if (parsed.ok !== true) {
      throw new Error('PaperStudio 返回了不完整的数据。 / PaperStudio returned incomplete data.')
    }
    return { data: parsed.data, model: typeof parsed.model === 'string' ? parsed.model : '', action: parsed.action }
  }

  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'paperstudio-launcher',
    order: 41,
  }, (props) => <PaperStudioDock sessionId={props.sessionId} runCommand={runCommand} />))

  ctx.slots.inject('conversation.chat.commandview', () => ctx.slots.register({
    name: 'conversation.chat.commandview',
    key: COMMAND_NAME,
  }, PaperStudioCommandRow))
}
