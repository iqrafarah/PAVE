import type { AylaAppAction } from '../../types/ayla';

// Something Ayla does in the app when you ask for it in so many words ("zet het thema op blauw", "open de map Stages",
// "ga terug"). It is your own instruction, so it is carried out at once, without a round of her brain; everything else
// still goes to Ayla. The words are those of the iPhone (iOS AylaAppCommand.swift).

export interface NamedForCommand {
  id: string;
  name: string;
}

/** What to do at once: one of her actions, one piece of evidence to open, or the vacancies of this chat to show. */
export type AylaAppCommand =
  | { kind: 'action'; action: AylaAppAction }
  | { kind: 'item'; itemId: string }
  | { kind: 'chatVacancies' };

interface CommandContext {
  folders?: NamedForCommand[];
  items?: NamedForCommand[];
  // Instellingen is open, so a bare "blauw" or "privacy" is about what is on screen.
  inSettings?: boolean;
}

const FILLERS = "(?:(?:eens|even|ff|me|mij|mijn|m'n|mn|de|het|je|jouw|maar|dan|nu|graag|alsjeblieft|aub|naar|op) )*";
const END = '(?: (?:alsjeblieft|aub|graag|even|eens|maar))*$';
const ITEM_KIND = 'bewijs|het bewijs|mijn bewijs|bewijsstuk|het bewijsstuk';
const FOLDER_KIND = 'map|de map|mijn map';

const THEMES: [words: string, theme: string][] = [
  ['groen|groene', 'green'], ['blauw|blauwe', 'blue'], ['goud|gouden|geel|gele', 'gold'], ['roze', 'pink'],
  ['oranje', 'orange'], ['paars|paarse', 'purple'], ['rood|rode', 'red'], ['limoen|lime', 'lime'],
];

const PAGES: [names: string, page: string][] = [
  ['weergave|uiterlijk', 'appearance'],
  ['ingelogde apparaten|apparaten', 'devices'],
  ['ayla instellingen|instellingen van ayla|geheugen', 'ayla'],
  ['privacy', 'privacy'],
  ['gegevens bewaren|verval', 'retention'],
  ['archief|mijn archief', 'archive'],
];

const ORDINALS: [words: string, place: string][] = [
  ['eerste|1|een', '1'], ['tweede|2|twee', '2'], ['derde|3|drie', '3'], ['vierde|4|vier', '4'], ['vijfde|5|vijf', '5'], ['laatste', 'last'],
];

/** Lowercase, without punctuation, quotes, apostrophes or accents, so "Diploma’s" is found by "diploma's" and "diplomas" alike. */
function plain(text: string) {
  return text
    .toLocaleLowerCase('nl')
    .replace(/["“”]/g, ' ')
    .replace(/['‘’]/g, '')
    .replace(/[.,!?;:]/g, ' ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escaped(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const action = (does: string, value?: string, target?: string): AylaAppCommand => ({
  kind: 'action',
  action: { do: does, ...(value ? { value } : {}), ...(target ? { target } : {}) },
});

/** The instruction in these words that PAVE carries out at once; null when the words are for Ayla. */
export function appCommandIn(text: string, context: CommandContext = {}): AylaAppCommand | null {
  const { folders = [], items = [], inSettings = false } = context;
  const asked = plain(text);
  const words = asked ? asked.split(' ').length : 0;
  if (!words || asked.length > 120) return null;
  const has = (pattern: string, within = asked) => new RegExp(pattern).test(within);
  // "open X", "ga naar de map X", "laat X zien", "X openen": the thing itself is what is opened. Nothing may follow
  // but a polite word, so "ik ga naar mijn stages kijken" stays a sentence for Ayla.
  const opens = (name: string, kind: string) =>
    has(`\\b(?:open|opent|toon|bekijk|naar|kies|selecteer|klik op|tik op|druk op) ${FILLERS}(?:(?:${kind}) )?(?:${name})${END}`) ||
    has(`\\blaat ${FILLERS}(?:(?:${kind}) )?(?:${name}) zien${END}`) ||
    has(`\\b(?:${name})(?: (?:${kind}))? ${FILLERS}(?:openen|bekijken|tonen|open)${END}`);
  const isOnly = (name: string) => has(`^${FILLERS}(?:${name})$`);
  const opensSomething = () =>
    has('^(?:(?:ayla|hey|hoi|kun je|kan je|wil je) )*(?:open|toon|bekijk|laat|ga naar|naar)\\b') || has('\\b(?:openen|bekijken|tonen|zien)$');

  if (has('^(ga )?(even |eens )?(een (stap|pagina) )?terug$|^vorige( pagina)?$')) return action('back');
  if (has('^(sluit|sluiten|doe dicht)( (dit|het|maar|de pagina|het scherm|de kluis|instellingen|de instellingen))*$')) return action('close');
  if (has('^(wat|welke|welk|waarom|hoe|wanneer|wie|waar|is|staat|heb|kan ik|zijn)\\b')) return null;
  // Two things in one sentence ("zet donker aan en open mijn stages") are for Ayla's brain, which does both.
  const afterSettings = asked.replace(/^(?:open|ga naar|naar) (?:(?:de|mijn|je) )?(?:instellingen|settings) en /, '');
  if (has('\\b(en dan|en daarna|daarna|vervolgens|en ook)\\b', afterSettings)) return null;
  if (has(' en (?:(?:ook|dan|graag|even) )*(?:open|toon|zet|maak|ga|kies|sluit|bewaar|verander|wijzig|laat|start|begin|archiveer|verwijder|pin)\\b', afterSettings)) return null;

  const changes = has('\\b(zet|zetten|maak|maken|kies|kiezen|verander|veranderen|wijzig|wijzigen|wissel|doe|selecteer|pas|gebruik|neem|stel)\\b');
  const off = has('\\b(uit|uitzetten|uitschakelen|niet)\\b');
  const on = !off && has('\\b(aan|aanzetten|inschakelen|wel)\\b');

  if (has('\\b(tekst bij (het )?praten|tekst bij de stem|ondertiteling|meelezen)\\b') && (on || off)) return action('setVoiceText', on ? 'on' : 'off');
  if (has('\\b(donkere modus|dark mode|nachtmodus|donker thema)\\b') && words <= 8) return action('setDisplayMode', off ? 'light' : 'dark');
  if (has('\\b(lichte modus|light mode|licht thema)\\b') && words <= 8) return action('setDisplayMode', off ? 'dark' : 'light');
  if (has('^(?:(?:zet|maak|het|de|app|pave|alles|op|graag|alsjeblieft) )*(donker|licht)$')) return action('setDisplayMode', has('donker$') ? 'dark' : 'light');
  if (has('\\b(licht of donker|weergavemodus)\\b.*\\bautomatisch\\b|\\bautomatisch (licht|donker|licht of donker)\\b')) return action('setDisplayMode', 'auto');

  const theme = THEMES.find(([names]) => has(`\\b(?:${names})\\b`))?.[1];
  if (theme) {
    // Short and about the app itself, so "maak een cv met een blauwe kop" stays a question for Ayla.
    const aboutTheme = has('\\b(thema|themakleur|kleurenthema|kleur van (de app|pave)|kleuren thema)\\b');
    const aboutApp = has('\\b(het|alles|pave|app)\\b');
    const onlyColour = isOnly(`(?:(?:thema|kleur|themakleur|naar|op|in) )*(?:${THEMES.map(([names]) => names).join('|')})`);
    if ((onlyColour && (inSettings || words > 1)) || (aboutTheme && words <= 10) || (changes && (words <= 3 || (aboutApp && words <= 6)))) {
      return action('setTheme', theme);
    }
  }
  if (has('\\b(tekst|letters|letter|lettergrootte|tekstgrootte)\\b') && words <= 8) {
    if (has('\\b(groter|grotere)\\b')) return action('setTextSize', 'bigger');
    if (has('\\b(kleiner|kleinere)\\b')) return action('setTextSize', 'smaller');
    if (has('\\b(groot|grote)\\b')) return action('setTextSize', 'large');
    if (has('\\b(klein|kleine)\\b')) return action('setTextSize', 'small');
    if (has('\\b(standaard|normaal|normale|gewoon|gewone)\\b')) return action('setTextSize', 'standard');
  }
  if (has('\\b(kluis|kluisweergave|weergave)\\b') && words <= 8) {
    if (has('\\b(lijst|lijstweergave)\\b')) return action('setVaultLayout', 'list');
    if (has('\\b(raster|rasterweergave|tegels|grid|blokken)\\b')) return action('setVaultLayout', 'grid');
  }

  if (has('\\bbewaarde vacatures?\\b') && (has('^(open|toon|laat|bekijk|ga naar|naar|mijn|wat zijn|welke)\\b') || words <= 4)) return action('openSavedVacancies');
  const vacancyPlace = () => ORDINALS.find(([names]) => has(`\\b(?:de |vacature |nummer )(?:${names})\\b`) || has(`\\b(?:${names})e? vacature\\b`))?.[1];
  if (has('\\b(bewaar|bewaren|sla)\\b') && !has('\\b(kluis|chat|gesprek|bestand|foto)\\b') && words <= 7) {
    const place = vacancyPlace();
    if (place) return action('saveVacancy', place);
    if (has('\\b(deze|die|dit|hem|vacature)\\b')) return action('saveVacancy');
  }
  if (has('\\bvacature\\b') && words <= 7 && opensSomething()) {
    const place = vacancyPlace();
    if (place) return action('openVacancy', place);
  }
  if (has('\\bvacatures\\b') && !has('\\b(zoek|zoeken|vind|vinden|nieuwe|andere|meer)\\b') && words <= 6 && opensSomething()) return { kind: 'chatVacancies' };
  const page = PAGES.find(([names]) => opens(names, 'pagina|de pagina') || (inSettings && isOnly(names)))?.[1];
  if (page) return action('openSettingsPage', page);

  const mentioned = (things: NamedForCommand[], kind: string) =>
    things
      .filter((thing) => {
        const name = plain(thing.name);
        return name.length >= 3 && opens(escaped(name), kind);
      })
      .sort((a, b) => b.name.length - a.name.length)[0] ?? null;
  const folder = mentioned(folders, FOLDER_KIND);
  const item = mentioned(items, ITEM_KIND);
  if (folder && (has('\\bmap\\b') || (item?.name.length ?? 0) <= folder.name.length)) return action('openFolder', undefined, folder.name);
  if (item) return { kind: 'item', itemId: item.id };
  return null;
}
