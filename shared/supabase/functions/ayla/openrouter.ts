// Calls the Mistral models, like the demo: if a model is slow, the next one starts alongside it and the first good
// answer wins. When the caller wants to see the answer while it is written (`onContent`), the models stream: the first
// one that starts writing wins and the others stop.
//
// Mistral Large and Medium come through Fontys's own gateway when its key is set (`FONTYS_API_KEY`, `FONTYS_BASE_URL`):
// that budget is the school's. The small model, and Large through OpenRouter as the last resort when the school's
// models fail or their budget is spent, come through OpenRouter. Without the Fontys key everything goes through
// OpenRouter, as before.
//
// On OpenRouter only models that Mistral hosts itself, and every request says so (`PROVIDER`): OpenRouter serves some
// Mistral models through other companies, and what people tell Ayla should go to Mistral alone. Models are retired
// without notice (mistral-medium-3.1 was, in 2026): a model that answers with an error is logged by name, and
// `node evals/run.ts` shows which ones still answer.

export const SMALL = 'mistralai/mistral-small-2603'
const STEADY = 'mistralai/mistral-large-2512'
const STRONG = 'mistralai/mistral-medium-3-5'
const FONTYS_STEADY = 'fontys-mistral-large-4-latest'
const FONTYS_STRONG = 'fontys-mistral-medium-3-5'

export const MODELS = [STEADY, STRONG, SMALL]
/**
 * How long the first model may take to start before the next one starts beside it. The next one is the strong model,
 * which costs three times as much and has no cache discount: at 3.5 s it answered most ordinary questions (2026-11-26).
 */
export const HEDGE_MS = 5000
/** OpenRouter may only send a request to Mistral's own servers. */
export const PROVIDER = { only: ['mistral'] }

/** Mistral Large 4 thinks before it writes (about 300 tokens for one sentence): room for that on top of the answer. */
const THINKING_ROOM = 2000
/** Rough dollars per million tokens in and out, for the logs and the eval budget: the gateway does not say what a call cost. */
const FONTYS_PRICES: Record<string, [input: number, output: number]> = { [FONTYS_STEADY]: [0.5, 1.5], [FONTYS_STRONG]: [1.5, 7.5] }

/** A setting from the function's environment, or from Node's when the evals run; nothing in the unit tests. */
function setting(name: string): string | undefined {
  try {
    return Deno.env.get(name) || undefined
  } catch {
    return (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.[name] || undefined
  }
}

const viaFontys = (model: string) => model.startsWith('fontys-')

/** Whether the school's gateway can be used: both its address and its key are set. */
export function fontysReady(): boolean {
  return !!setting('FONTYS_API_KEY') && !!setting('FONTYS_BASE_URL')
}

/** How much thinking a turn asks for: a greeting, an ordinary question, or real work. */
export type Effort = 'light' | 'normal' | 'hard'

/**
 * The models for a turn, the best fit first; the others still join when it is slow or fails. Hard work starts with the
 * strongest model and gives it longer to begin, so the quicker ones do not take the turn from it. The small model
 * follows the prompt least well: outside a greeting it is a late resort (Mistral refuses requests when it is busy,
 * and the turn then goes to the next model at once). With the school's gateway, Large through OpenRouter comes after
 * its two models, so Ayla keeps answering when the school's budget is spent.
 */
export function modelsFor(effort: Effort, fontys = fontysReady()): { models: string[]; hedgeMs: number } {
  if (fontys) {
    switch (effort) {
      case 'light': return { models: [SMALL, FONTYS_STEADY, FONTYS_STRONG, STEADY], hedgeMs: 2500 }
      case 'hard': return { models: [FONTYS_STRONG, FONTYS_STEADY, STEADY, SMALL], hedgeMs: 6000 }
      default: return { models: [FONTYS_STEADY, FONTYS_STRONG, STEADY, SMALL], hedgeMs: HEDGE_MS }
    }
  }
  switch (effort) {
    case 'light': return { models: [SMALL, STEADY, STRONG], hedgeMs: 2500 }
    case 'hard': return { models: [STRONG, STEADY, SMALL], hedgeMs: 6000 }
    default: return { models: [STEADY, STRONG, SMALL], hedgeMs: HEDGE_MS }
  }
}
const TIMEOUT_MS = 25000

/**
 * OpenRouter, unless OPENROUTER_BASE_URL points elsewhere: the iOS integration tests set it to a fake OpenRouter on the
 * same machine (ios/scripts/fake-openrouter.mjs). Never set on the hosted project.
 */
export function completionsURL(): string {
  return `${(setting('OPENROUTER_BASE_URL') || 'https://openrouter.ai/api/v1').replace(/\/+$/, '')}/chat/completions`
}

/** Where a model's request goes, with which key. The fake OpenRouter of the iOS tests takes the school's models too. */
function endpointFor(model: string, openRouterKey: string): { url: string; key: string } {
  if (!viaFontys(model) || setting('OPENROUTER_BASE_URL')) return { url: completionsURL(), key: openRouterKey }
  return { url: `${setting('FONTYS_BASE_URL')!.replace(/\/+$/, '')}/chat/completions`, key: setting('FONTYS_API_KEY')! }
}

export type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string | ContentPart[] }

export interface CompleteOptions {
  /** Called with everything the model wrote so far, while it writes. */
  onContent?: (contentSoFar: string) => void
  /** Stops the models, for instance when the user taps stop. */
  signal?: AbortSignal
  /** Picks the models for this turn; without it, the ones this function was made with. */
  effort?: Effort
  /** More room than usual for this answer, such as a match for every vacancy. */
  maxTokens?: number
  /** Another shape than usual for this answer, such as the round that only compares vacancies. */
  schema?: object
}

export type Complete = (messages: ChatMessage[], options?: CompleteOptions) => Promise<{ model: string; content: string }>

/** What one call cost: tokens in, the part of them that came from Mistral's cache, tokens out, and dollars. */
export interface Usage { model: string; promptTokens: number; cachedTokens: number; completionTokens: number; cost: number }

/** A chat reply is short; a whole evidence item with its skills and sources needs more room, and more time with photos. */
export interface CompletionLimits { maxTokens?: number; timeoutMs?: number; onUsage?: (usage: Usage) => void }

/** The usage block as a `Usage`, with an estimate of the cost when the gateway leaves it out; nothing when it is missing. */
export function usageFrom(model: string, usage: any): Usage | null {
  if (!usage || typeof usage.prompt_tokens !== 'number') return null
  const completionTokens = usage.completion_tokens ?? 0
  const price = FONTYS_PRICES[model]
  return {
    model,
    promptTokens: usage.prompt_tokens,
    cachedTokens: usage.prompt_tokens_details?.cached_tokens ?? 0,
    completionTokens,
    cost: typeof usage.cost === 'number' ? usage.cost : price ? (usage.prompt_tokens * price[0] + completionTokens * price[1]) / 1_000_000 : 0,
  }
}

/** What differs per gateway: OpenRouter's choice of host and cost, or the school's room to think and usage in a stream. */
function extrasFor(model: string, maxTokens: number, streams: boolean): Record<string, unknown> {
  if (!viaFontys(model)) return { max_tokens: maxTokens, provider: PROVIDER, usage: { include: true } }
  return {
    max_tokens: model === FONTYS_STEADY ? maxTokens + THINKING_ROOM : maxTokens,
    ...(model === FONTYS_STEADY ? { reasoning_effort: 'low' } : {}),
    ...(streams ? { stream_options: { include_usage: true } } : {}),
  }
}

export function openRouterCompletion(
  apiKey: string,
  responseSchema: object,
  fetchImpl: typeof fetch = fetch,
  models = MODELS,
  hedgeMs = HEDGE_MS,
  limits: CompletionLimits = {},
): Complete {
  const maxTokens = limits.maxTokens ?? 600
  const timeoutMs = limits.timeoutMs ?? TIMEOUT_MS
  return (messages, options = {}) => {
    const controllers: AbortController[] = []
    const streams = !!options.onContent
    // Only the standard list is chosen per turn: a caller that chose its own models keeps them.
    const chosen = models === MODELS
      ? { models: modelsFor(options.effort ?? 'normal').models, hedgeMs: options.effort ? modelsFor(options.effort).hedgeMs : hedgeMs }
      : { models, hedgeMs }
    const turnModels = chosen.models
    const turnHedgeMs = chosen.hedgeMs
    const turnTokens = options.maxTokens ?? maxTokens
    let next = 0
    let failed = 0
    let done = false
    let leader: string | undefined

    return new Promise((resolve, reject) => {
      const stopAll = () => controllers.forEach((c) => c.abort())
      if (options.signal?.aborted) return reject(new DOMException('stopped', 'AbortError'))
      options.signal?.addEventListener('abort', () => {
        if (done) return
        done = true
        stopAll()
        reject(new DOMException('stopped', 'AbortError'))
      })

      const launch = () => {
        if (done || leader || next >= turnModels.length) return
        const model = turnModels[next++]
        const controller = new AbortController()
        controllers.push(controller)
        const hedge = setTimeout(launch, turnHedgeMs)
        const timeout = setTimeout(() => controller.abort(), timeoutMs)

        const endpoint = endpointFor(model, apiKey)
        fetchImpl(endpoint.url, {
          method: 'POST',
          headers: { Authorization: `Bearer ${endpoint.key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            temperature: 0.4,
            messages,
            ...extrasFor(model, turnTokens, streams),
            ...(streams ? { stream: true } : {}),
            response_format: { type: 'json_schema', json_schema: { name: 'ayla_reply', strict: true, schema: options.schema ?? responseSchema } },
          }),
          signal: controller.signal,
        })
          .then(async (response) => {
            if (!response.ok) {
              // The name of the model and the status only, never what was asked: a retired model shows up here.
              console.warn(`ayla: ${model} answered ${response.status}`)
              throw new Error(`${model} answered ${response.status}`)
            }
            if (!streams) {
              const json = await response.json()
              const usage = usageFrom(model, json?.usage)
              if (usage) limits.onUsage?.(usage)
              return textOf(json?.choices?.[0]?.message?.content)
            }
            return await readStream(response, (usage) => { const u = usageFrom(model, usage); if (u) limits.onUsage?.(u) }, (content) => {
              if (done) return
              if (!leader) {
                // This model writes first: it answers, the others stop.
                leader = model
                clearTimeout(hedge)
                controllers.filter((c) => c !== controller).forEach((c) => c.abort())
              }
              if (leader === model) options.onContent?.(content)
            })
          })
          .then((content) => {
            clearTimeout(hedge)
            clearTimeout(timeout)
            if (typeof content !== 'string' || !content.trim()) throw new Error(`empty answer from ${model}`)
            if (done) return
            done = true
            stopAll()
            resolve({ model, content })
          })
          .catch((error) => {
            clearTimeout(hedge)
            clearTimeout(timeout)
            if (done) return
            // Once a model has started writing, its failure is the answer's failure.
            if (leader === model || ++failed === turnModels.length) {
              done = true
              stopAll()
              reject(error)
            } else if (!leader) {
              launch()
            }
          })
      }
      launch()
    })
  }
}

const MAX_TRAILING_SPACE = 120

/**
 * The text a model wrote. A model that thinks first (Mistral Large 4) sends a list of parts: its thinking, which stays
 * out, and the text, which can start in the same part as the last of the thinking.
 */
export function textOf(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.map((part) => (part?.type === 'text' && typeof part.text === 'string' ? part.text : '')).join('')
}

/** Reads the server-sent events and returns everything the model wrote. */
async function readStream(response: Response, onUsage: (usage: unknown) => void, onContent: (content: string) => void): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let buffer = ''
  let content = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let newline: number
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim()
      buffer = buffer.slice(newline + 1)
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') return content
      try {
        const chunk = JSON.parse(data)
        if (chunk?.usage) onUsage(chunk.usage)
        const delta = textOf(chunk?.choices?.[0]?.delta?.content)
        if (delta) {
          content += delta
          // A model that only writes spaces and tabs any more never finishes its JSON: what it wrote is the answer.
          if (content.length - content.trimEnd().length > MAX_TRAILING_SPACE) {
            await reader.cancel().catch(() => {})
            return content.trimEnd()
          }
          onContent(content)
        }
      } catch {
        // A comment or keep-alive line.
      }
    }
  }
  return content
}
