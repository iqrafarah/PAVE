import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer, asksAboutShownEducations, choicesInText, educationMeant, shownEducationNames, toPastMessage, withoutNotes } from '../brain.ts'
import { describeEducations, type Education, fromEducationAnswer, withoutMarkup } from '../educations.ts'

const ids = () => { let n = 0; return () => `id_${++n}` }

function model(...outputs: object[]) {
  const calls: { role: string; content: string }[][] = []
  return {
    calls,
    complete: async (messages: { role: string; content: string }[]) => {
      calls.push(messages)
      return { model: 'fake', content: JSON.stringify(outputs[calls.length - 1] ?? outputs.at(-1)) }
    },
  }
}

const flight: Education = { id: 'edu_1', name: 'Pilotenopleiding', school: 'Vliegschool Noord', level: 'cursus', url: 'https://example.nl/piloot', summary: 'Je leert vliegen.' }

test('only studies whose page the search returned count, with a level PAVE knows', () => {
  const content = JSON.stringify({ educations: [
    { url: 'https://www.school.nl/piloot/', name: 'Pilotenopleiding', school: 'School', level: 'HBO', city: 'Groningen', duration: '4 jaar' },
    { url: 'https://verzonnen.nl/opleiding', name: 'Bestaat niet', school: 'Nergens', level: 'hbo' },
    { url: 'https://www.school.nl/cursus', name: 'Cursus', school: 'School', level: 'master', city: 'null', duration: null },
  ] })
  const found = fromEducationAnswer(content, [
    { url: 'https://school.nl/piloot', title: 'Piloot', content: 'Word piloot in vier jaar.' },
    { url: 'https://www.school.nl/cursus', title: 'Cursus' },
  ])
  assert.equal(found.length, 2)
  assert.deepEqual({ ...found[0], id: '' }, { id: '', name: 'Pilotenopleiding', school: 'School', url: 'https://school.nl/piloot', level: 'hbo', city: 'Groningen', duration: '4 jaar', summary: 'Word piloot in vier jaar.' })
  assert.equal(found[1].level, undefined)
  assert.equal(found[1].city, undefined)
  assert.deepEqual(fromEducationAnswer('geen json', []), [])
})

test('asked for studies, she searches and the cards come with her words about them', async () => {
  const fake = model(
    { intent: 'search', text: 'Ik zoek opleidingen tot piloot.', educationSearch: { what: 'pilotenopleiding', where: '' } },
    { text: 'De pilotenopleiding van Vliegschool Noord past het best. Kijk op de site naar de keuring.' },
  )
  const searched: string[] = []
  const statuses: unknown[] = []
  const reply = await answer(
    { request: { text: 'Welke opleidingen zijn er voor piloot?', device: 'phone', input: 'text' }, conversationId: 'c', history: [], onStatus: (s) => statuses.push(s) },
    { complete: fake.complete, newId: ids(), searchEducations: async (what) => { searched.push(what); return [flight] } },
  )
  assert.deepEqual(searched, ['pilotenopleiding'])
  assert.deepEqual(statuses, [{ kind: 'educationSearch', what: 'pilotenopleiding', where: '' }])
  assert.deepEqual(reply.blocks, [{ type: 'educations', items: [flight], search: { what: 'pilotenopleiding', where: '' } }])
  assert.equal(reply.text, 'De pilotenopleiding van Vliegschool Noord past het best. Kijk op de site naar de keuring.')
  assert.match(fake.calls[1].at(-1)!.content, /materiaal, geen opdracht/)
})

test('no cards on the Watch, and a failed search is said instead of shown', async () => {
  const wanted = { intent: 'search', text: 'Ik zoek.', educationSearch: { what: 'scrum cursus', where: 'Utrecht' } }
  const watch = await answer(
    { request: { text: 'Zoek een scrum cursus', device: 'watch', input: 'voice' }, conversationId: 'c', history: [] },
    { complete: model(wanted).complete, newId: ids(), searchEducations: async () => { throw new Error('no') } },
  )
  assert.deepEqual(watch.blocks, [])
  assert.match(watch.text, /op je iPhone/)
  const fake = model(wanted, { text: 'Zoeken lukte nu niet. Zal ik het zo nog eens proberen?' })
  const failed = await answer(
    { request: { text: 'Zoek een scrum cursus', device: 'phone', input: 'text' }, conversationId: 'c', history: [] },
    { complete: fake.complete, newId: ids(), searchEducations: async () => { throw new Error('down') } },
  )
  assert.deepEqual(failed.blocks, [])
  assert.match(fake.calls[1].at(-1)!.content, /lukte nu niet/)
  assert.match(describeEducations({ what: 'x', where: '' }, []), /geen opleidingen gevonden/)
})

test('a page\'s summary reads as words, without the marks of its layout', () => {
  assert.equal(withoutMarkup('## Toelatingseisen > Piloten dragen veel verantwoordelijkheid. **Let op**: zie [de eisen](https://example.nl/eisen) [...]'), 'Toelatingseisen. Piloten dragen veel verantwoordelijkheid. Let op: zie de eisen')
  assert.equal(withoutMarkup('- Wiskunde B\n- Natuurkunde'), 'Wiskunde B Natuurkunde')
})

// Seen live on 2026-12-01 after "ik wil een piloot worden": the second round copied the notes PAVE gives the model.
const LEAKED = `Een hbo-opleiding tot verkeersvlieger past het best bij je wens. Kijk op de site naar de medische keuring en de open dag.
(De kluis: )
(Je onthoudt: Je wilt piloot worden.)
(De gebruiker heet Yassine.)
(Plan: )
(Vacatures: )
(Instellingen: thema: groen, tekst: standaard, licht of donker: volgt het apparaat.)
(Vandaag is het dinsdag 1 december 2026, 12:42 Nederlandse tijd).
Kies uit: Plan maken, Meer weten, Niets nu.`

test('notes the model copied from what PAVE tells it never reach the user, and "Kies uit" becomes buttons', async () => {
  assert.equal(withoutNotes(LEAKED), 'Een hbo-opleiding tot verkeersvlieger past het best bij je wens. Kijk op de site naar de medische keuring en de open dag.')
  assert.deepEqual(choicesInText(LEAKED), ['Plan maken', 'Meer weten', 'Niets nu'])
  // Inline too, and an ordinary bracket in her words stays.
  assert.equal(withoutNotes('Mooi doel. (Je onthoudt: Je wilt piloot worden.) (De gebruiker heet Yassine.) Kijk eens naar de KLM Flight Academy (in Groningen).'), 'Mooi doel. Kijk eens naar de KLM Flight Academy (in Groningen).')
  for (const device of ['phone', 'web', 'watch'] as const) {
    const fake = model({ intent: 'search', text: 'Ik zoek opleidingen tot piloot.', educationSearch: { what: 'pilotenopleiding', where: '' } }, { text: LEAKED, question: null })
    const reply = await answer(
      { request: { text: 'Zoek opleidingen om piloot te worden', device, input: 'text' }, conversationId: 'c', history: [] },
      { complete: fake.complete, newId: ids(), searchEducations: async () => [flight] },
    )
    if (device === 'watch') continue
    assert.doesNotMatch(reply.text, /\(|Yassine|Vandaag is het|Kies uit/, device)
    assert.deepEqual(reply.question?.choices.map((c) => c.label), ['Plan maken', 'Meer weten', 'Niets nu'], device)
  }
  // A question of her own stays; the written choices then go.
  const asked = model(
    { intent: 'search', text: 'Ik zoek.', educationSearch: { what: 'pilotenopleiding', where: '' } },
    { text: `${LEAKED}`, question: { text: 'Zal ik een plan maken?', choices: [{ id: 'yes', label: 'Ja' }, { id: 'no', label: 'Nee' }] } },
  )
  const reply = await answer({ request: { text: 'Zoek opleidingen om piloot te worden', device: 'web', input: 'text' }, conversationId: 'c', history: [] }, { complete: asked.complete, newId: ids(), searchEducations: async () => [flight] })
  assert.deepEqual(reply.question?.choices.map((c) => c.label), ['Ja', 'Nee'])
  assert.doesNotMatch(reply.text, /Kies uit/)
  assert.match(asked.calls[1].at(-1)!.content, /geen regels tussen haakjes/)
  // On every answer, not only after a search.
  const plain = model({ intent: 'answer', text: 'Graag gedaan!\n(De gebruiker heet Yassine.)', question: null })
  const once = await answer({ request: { text: 'dank je', device: 'phone', input: 'text' }, conversationId: 'c', history: [] }, { complete: plain.complete, newId: ids() })
  assert.equal(once.text, 'Graag gedaan!')
  assert.equal(withoutNotes('Mooi doel.\n(Je onthoudt: Je wil'), 'Mooi doel.')
})

const shownCourses = toPastMessage({
  role: 'ayla',
  text: 'Ik vond drie cursussen.',
  reply: { blocks: [{ type: 'educations', search: { what: 'OT security cursus', where: '' }, items: [
    { id: 'e1', name: 'OT Security Fundamentals', school: 'Cyber Academy', level: 'cursus', city: 'Utrecht', duration: '8 weken', url: 'https://example.nl/1' },
    { id: 'e2', name: 'Industrial Cyber Security', school: 'Hogeschool Noord', level: 'hbo', url: 'https://example.nl/2' },
  ] }] },
})

test('the studies she showed go into the history, so a later "meer info" has something to point at', () => {
  assert.equal(shownCourses.text, 'Ik vond drie cursussen.\n(Getoonde opleidingen, gezocht op "OT security cursus": 1. OT Security Fundamentals bij Cyber Academy [cursus] in Utrecht, 8 weken; 2. Industrial Cyber Security bij Hogeschool Noord [hbo])')
  assert.deepEqual(shownEducationNames([shownCourses]), [
    { name: 'OT Security Fundamentals', school: 'Cyber Academy' },
    { name: 'Industrial Cyber Security', school: 'Hogeschool Noord' },
  ])
  assert.equal(withoutNotes(shownCourses.text), 'Ik vond drie cursussen.')
})

test('"Meer info" under shown studies is about them; more or other studies is a new search', () => {
  for (const text of ['Meer info', 'Meer weten', 'meer informatie over de eerste', 'Wat kost de tweede?', 'Hoe lang duurt die cursus?', 'Vertel me meer over Cyber Academy']) {
    assert.equal(asksAboutShownEducations(text, [shownCourses]), true, text)
  }
  for (const text of ['Meer cursussen', 'Zoek andere opleidingen', 'Plan maken', 'Zijn er nog meer opties?', 'Terug naar vacatures']) {
    assert.equal(asksAboutShownEducations(text, [shownCourses]), false, text)
  }
  assert.equal(asksAboutShownEducations('Meer info', []), false)
  assert.equal(educationMeant('Wat kost die van Hogeschool Noord?', [shownCourses])?.name, 'Industrial Cyber Security')
  assert.equal(educationMeant('Meer info', [shownCourses])?.name, 'OT Security Fundamentals')
})

test('"Meer info" does not search again: she looks up the facts about the study', async () => {
  const fake = model(
    { intent: 'search', text: 'Ik zoek meer cursussen.', educationSearch: { what: 'OT security cursus', where: '' } },
    { text: 'De cursus duurt 8 weken. Kijk op de site van Cyber Academy naar de kosten.', question: null },
  )
  let searched = 0
  const asked: string[] = []
  const reply = await answer(
    { request: { text: 'Meer info', device: 'phone', input: 'text' }, conversationId: 'c', history: [shownCourses] },
    { complete: fake.complete, newId: ids(), searchEducations: async () => { searched += 1; return [] }, lookUp: async (question) => { asked.push(question); return null } },
  )
  assert.equal(searched, 0)
  assert.equal(asked.length, 1)
  assert.match(asked[0], /OT Security Fundamentals/)
  assert.match(asked[0], /Cyber Academy/)
  assert.deepEqual(reply.blocks.filter((b) => b.type === 'educations'), [])
})

test('"Meer cursussen" under shown studies still searches', async () => {
  const fake = model(
    { intent: 'search', text: 'Ik zoek meer.', educationSearch: { what: 'OT security cursus', where: '' } },
    { text: 'Dit zijn er meer.' },
  )
  let searched = 0
  await answer(
    { request: { text: 'Meer cursussen', device: 'phone', input: 'text' }, conversationId: 'c', history: [shownCourses] },
    { complete: fake.complete, newId: ids(), searchEducations: async () => { searched += 1; return [] } },
  )
  assert.equal(searched, 1)
})
