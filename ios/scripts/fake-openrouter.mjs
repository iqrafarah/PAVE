// A fake OpenRouter for the iOS integration tests: the local `ayla` edge function talks to this instead of the real
// model (OPENROUTER_BASE_URL in shared/supabase/functions/.env). It always gives the same answer, costs nothing and
// needs no key. Started and stopped by ios/scripts/integration-tests.sh.
//
//   POST /api/v1/chat/completions   answers like OpenRouter: streamed (server-sent events) or as one JSON
//   GET  /requests                  what it was asked so far, for the tests to check
import { createServer } from 'node:http'

const PORT = Number(process.env.FAKE_OPENROUTER_PORT ?? 55399)

// The same text the tests expect (AylaIntegrationTests.swift).
export const ANSWER_TEXT = 'Hallo! Dit is een testantwoord van de nep-OpenRouter.'

// What the model writes for Ayla's reply schema: the minimal shape brain.ts accepts (see ayla/tests/brain.test.ts).
const answer = (fields) => JSON.stringify({ text: ANSWER_TEXT, question: null, navigation: null, vacancySearch: null, title: 'Testgesprek', ...fields })
const reply = answer({})

// The end-to-end tests (ios/PAVEUITests) go through Ayla's real routes: a search, a plan. The same question always gets
// the same answer; anything else gets the plain test answer above, which the integration tests expect.
const VACANCIES = [
  { url: 'https://www.nationalevacaturebank.nl/vacature/e2e-planner-kade', title: 'Planner logistiek', company: 'Kade Logistiek', city: 'Breda', employment: 'fullTime', snippet: 'Je plant de ritten van twintig chauffeurs en werkt samen met het magazijn. Ervaring met plannen is een pre.' },
  { url: 'https://www.nationalevacaturebank.nl/vacature/e2e-magazijn-olympia', title: 'Magazijnmedewerker Dagdienst', company: 'Olympia', city: 'Breda', employment: 'fullTime', snippet: 'Je verwerkt inkomende en uitgaande goederen in een team van tien collega\'s.' },
  { url: 'https://www.nationalevacaturebank.nl/vacature/e2e-assistent-planner', title: 'Assistent planner', company: 'Logistic Force', city: 'Tilburg', employment: 'partTime', snippet: 'Je helpt de planners met de weekplanning.' },
]
const PLAN = {
  name: 'Scrum-certificaat halen',
  goal: 'Mijn Scrum-certificaat halen',
  steps: [
    { title: 'Een cursus kiezen', summary: 'Kies een cursus die op het PSM I-examen voorbereidt.', kind: 'research' },
    { title: 'De Scrum Guide lezen', summary: 'Het examen toetst de Scrum Guide.', kind: 'action' },
    { title: 'Twee proefexamens maken', summary: 'Haal twee keer 85% voordat je het examen doet.', kind: 'milestone' },
    { title: 'Het certificaat in je kluis zetten', summary: 'Zet het certificaat in je kluis en laat het verifiëren.', kind: 'evidence' },
  ],
}

/** What the fake answers to one request: an OpenRouter message (content, and sources for a web search). */
function respond(parsed) {
  const said = lastUserText(parsed.messages) ?? ''
  if (Array.isArray(parsed.plugins) && parsed.plugins.some((p) => p.id === 'web')) {
    const system = parsed.messages?.find((m) => m.role === 'system')?.content ?? ''
    if (!/vacatures/i.test(system)) return { content: '{"items":[]}', annotations: [] }
    return {
      content: JSON.stringify({ vacancies: VACANCIES.map(({ snippet, ...v }) => v) }),
      annotations: VACANCIES.map((v) => ({ type: 'url_citation', url_citation: { url: v.url, title: v.title, content: v.snippet } })),
    }
  }
  if (/Dit zijn de gevonden vacatures/.test(said)) {
    return { content: answer({ text: 'Ik vond drie vacatures voor planner in en rond Breda. Planner logistiek bij Kade Logistiek sluit het best aan bij wat je zoekt.', title: null }) }
  }
  if (/^\s*nee\s*$/i.test(said.split('\n').pop() ?? '')) {
    return { content: answer({ text: 'Prima, dan kijk ik niet in je kluis. Vraag gerust door over een van deze vacatures.', title: null }) }
  }
  if (/\bvacatures?\b/i.test(said) && /\bzoek/i.test(said)) {
    return { content: answer({ intent: 'search', text: 'Ik zoek vacatures voor planner in Breda.', vacancySearch: { what: 'planner', where: 'Breda', also: null }, title: 'Vacatures als planner' }) }
  }
  if (/\bmaak\w*\b.*\bplan\b/i.test(said)) {
    return { content: answer({ intent: 'propose', text: 'Je plan staat klaar bovenaan dit gesprek. De eerste stap is: een cursus kiezen.', newPlan: PLAN, title: 'Scrum-certificaat' }) }
  }
  return { content: reply }
}

const requests = []

function lastUserText(messages) {
  const last = [...(messages ?? [])].reverse().find((m) => m.role === 'user')
  if (!last) return null
  return typeof last.content === 'string' ? last.content : JSON.stringify(last.content)
}

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/requests') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify(requests))
  }
  if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
    res.writeHead(404)
    return res.end()
  }

  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    let parsed = {}
    try {
      parsed = JSON.parse(body)
    } catch {
      res.writeHead(400)
      return res.end()
    }
    requests.push({ model: parsed.model, stream: !!parsed.stream, userText: lastUserText(parsed.messages) })

    const { content, annotations } = respond(parsed)
    if (!parsed.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content, ...(annotations ? { annotations } : {}) } }] }))
    }

    // Streamed in small pieces, like a real model, so the app also gets the text while it is being written.
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
    res.write(': OPENROUTER PROCESSING\n\n')
    for (let i = 0; i < content.length; i += 12) {
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: content.slice(i, i + 12) } }] })}\n\n`)
    }
    res.write('data: [DONE]\n\n')
    res.end()
  })
})

server.listen(PORT, '0.0.0.0', () => console.log(`fake OpenRouter on http://127.0.0.1:${PORT}`))
