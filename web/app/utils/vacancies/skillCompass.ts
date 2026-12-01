import type { Vacancy } from '~/types/ayla';
import type { VaultItem } from '~/types/vault';

/**
 * "Wat werkgevers vragen" (iOS SkillCompass): over the vacancies you kept, found and applied for, which skills are
 * asked most, which of them you can show with evidence, and which you still miss, the most asked first.
 */
export interface CompassSkill {
  id: string;
  name: string;
  // The vacancies that ask for it, by title and company.
  vacancies: string[];
  // Evidence in the vault that names this skill, by title; empty for a skill you still miss.
  evidence: string[];
  isVerified: boolean;
}

export interface CompassResult {
  missing: CompassSkill[];
  have: CompassSkill[];
  vacancyCount: number;
}

export function buildSkillCompass(vacancies: Vacancy[], items: VaultItem[]): CompassResult {
  const unique = uniqueVacancies(vacancies);
  const asked = new Map<string, { name: string; vacancies: string[]; isMissing: boolean }>();
  for (const vacancy of unique) {
    const label = vacancy.company ? `${vacancy.title} bij ${vacancy.company}` : vacancy.title;
    const links = [
      ...vacancy.matches.map((link) => ({ link, isGap: false })),
      ...vacancy.skillGap.map((link) => ({ link, isGap: true })),
    ];
    for (const { link, isGap } of links) {
      const name = link.skill.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const entry = asked.get(key) ?? { name, vacancies: [], isMissing: isGap };
      if (!entry.vacancies.includes(label)) entry.vacancies.push(label);
      // Missing for one vacancy but matched for another: the vault says whether you have it.
      entry.isMissing = entry.isMissing && isGap;
      asked.set(key, entry);
    }
  }

  const usable = items.filter((item) => !item.archivedAt && item.status !== 'rejected');
  const missing: CompassSkill[] = [];
  const have: CompassSkill[] = [];
  for (const [id, entry] of asked) {
    const proof = usable.filter((item) => item.skills.some((skill) => skill.toLowerCase() === id));
    const skill: CompassSkill = {
      id,
      name: entry.name,
      vacancies: entry.vacancies,
      evidence: proof.map((item) => item.title),
      isVerified: proof.some((item) => item.status === 'verified'),
    };
    if (!proof.length && entry.isMissing) missing.push(skill);
    else have.push(skill);
  }
  const order = (a: CompassSkill, b: CompassSkill) =>
    b.vacancies.length - a.vacancies.length || a.name.localeCompare(b.name, 'nl', { numeric: true });
  return { missing: missing.sort(order), have: have.sort(order), vacancyCount: unique.length };
}
