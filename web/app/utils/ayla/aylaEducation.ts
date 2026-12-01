import type { AylaEducation } from '~/types/ayla';
import type { PlanTemplateStep } from '~/types/plan';

// The words and the plan steps around the studies and courses Ayla finds (iOS EducationMessages and AylaEducation;
// docs/ui-teksten.md).

export const EDUCATION_FOUND = (count: number) => (count === 1 ? '1 opleiding gevonden' : `${count} opleidingen gevonden`);
export const EDUCATION_OPEN_SITE = 'Bekijk de site';
export const EDUCATION_OPENS_NEW_TAB = 'opent in een nieuw tabblad';
export const EDUCATION_ADD_TO_PLAN = 'Zet in plan';
export const EDUCATION_IN_PLAN = 'In je plan';
export const EDUCATION_MAKE_PLAN = 'Maak er een plan van';
export const EDUCATION_ADDED_TO = (plan: string) => `Staat als stap in ${plan}.`;
export const EDUCATION_PLAN_MADE = (plan: string) => `Plan ${plan} gemaakt.`;

// What the app tells Ayla after the card's button (CARD_RESULT in the Ayla function): her round goes on from here.
// Never shown to the user; the words start the way the server recognises.
const CARD_RESULT = 'Gekozen op een kaart:';
export const EDUCATION_CARD_PLAN_RESULT = (education: AylaEducation, plan: string) =>
  `${CARD_RESULT} van de opleiding ${education.name} bij ${education.school} is het plan ${plan} gemaakt.`;
export const EDUCATION_CARD_STEP_RESULT = (education: AylaEducation, plan: string) =>
  `${CARD_RESULT} de opleiding ${education.name} bij ${education.school} staat nu als stap in het plan ${plan}.`;
export const EDUCATION_CHECK_ON_SITE = 'Toelating, kosten en open dagen staan op de site van de school.';
export const AYLA_SOURCES_TITLE = 'Bronnen';

/** The keys a plan step keeps the page under, the same as on iOS, so the step opens it there too. */
export const EDUCATION_URL_KEY = 'educationURL';
export const EDUCATION_ID_KEY = 'educationID';

const LEVEL_NAMES: Record<string, string> = { mbo: 'MBO', hbo: 'HBO', wo: 'WO', cursus: 'Cursus' };

/** Level, place and length, as far as the page says them. */
export function educationDetails(education: AylaEducation): string[] {
  return [education.level ? LEVEL_NAMES[education.level] : undefined, education.city, education.duration].filter((part): part is string => Boolean(part));
}

/** The summary as words to read: a page's layout marks ("## Kop > tekst", "**vet**") are not shown. */
export function readableEducationSummary(summary: string | undefined): string | null {
  const text = (summary ?? '')
    .replace(/(^|\s)#{1,6}\s+/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .replace(/\s[>|]\s/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
  return text || null;
}

/** The step a study becomes in a plan: look into it, with the page at hand. */
export function educationPlanStep(education: AylaEducation): PlanTemplateStep {
  return {
    title: `${education.name} bij ${education.school} bekijken`.slice(0, 80),
    summary: educationDetails(education).join(' · '),
    kind: 'research',
    metadata: { [EDUCATION_URL_KEY]: education.url, [EDUCATION_ID_KEY]: education.id },
  };
}

export function educationPlanGoal(education: AylaEducation) {
  return `Beginnen aan ${education.name} bij ${education.school}`;
}

/** The plan for one study when there is none yet: look, check, visit, get the evidence ready, apply. */
export function educationPlanSteps(education: AylaEducation): PlanTemplateStep[] {
  return [
    educationPlanStep(education),
    { title: 'Toelatingseisen nakijken', summary: 'Wat de school vraagt aan vooropleiding, keuring of toets', kind: 'research' },
    { title: 'Naar een open dag of meeloopdag', summary: '', kind: 'action' },
    { title: 'Bewijs klaarzetten in je kluis', summary: "Diploma's en cijferlijsten die de school vraagt", kind: 'evidence' },
    { title: 'Aanmelden', summary: '', kind: 'milestone' },
  ];
}

/** The site a source is on, without "www.", as its chip shows it. */
export function sourceSite(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
