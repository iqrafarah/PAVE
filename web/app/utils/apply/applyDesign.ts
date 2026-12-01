import type { ApplyDocument, ApplyDraft, ApplyPalette, ApplySectionKind, ApplyTemplate, ApplyTemplateStyle } from '~/types/apply';

// How a CV and a letter look (iOS ApplicationTemplate, ApplicationPalette and ApplicationPage). The colours are those
// of the document itself, the same on paper as on iOS; they are not colours of the web app.

/** The designs, from plain to rich: the gallery shows them in this order. */
export const APPLY_TEMPLATES: ApplyTemplate[] = ['plain', 'frame', 'line', 'sage', 'night', 'column', 'block', 'coral', 'halo', 'tilt'];
export const APPLY_PALETTES: ApplyPalette[] = ['pave', 'sage', 'ocean', 'teal', 'night', 'coral', 'rose', 'lavender', 'mono'];
export const APPLY_TEMPLATE_STYLES: ApplyTemplateStyle[] = ['business', 'creative', 'minimal', 'elegant'];
export const APPLY_SECTION_KINDS: ApplySectionKind[] = ['experience', 'education', 'certificates', 'projects'];

/** The palette a design starts with. */
export const APPLY_TEMPLATE_PALETTE: Record<ApplyTemplate, ApplyPalette> = {
  plain: 'ocean',
  frame: 'mono',
  line: 'pave',
  sage: 'sage',
  night: 'night',
  column: 'teal',
  block: 'lavender',
  coral: 'coral',
  halo: 'rose',
  tilt: 'teal',
};

export const APPLY_TEMPLATE_KINDS: Record<ApplyTemplate, ApplyTemplateStyle[]> = {
  plain: ['business', 'minimal'],
  frame: ['minimal', 'elegant'],
  line: ['minimal'],
  sage: ['elegant'],
  night: ['business'],
  column: ['business', 'creative'],
  block: ['creative', 'business'],
  coral: ['creative'],
  halo: ['creative', 'elegant'],
  tilt: ['creative'],
};

/** Made for a photo; the others leave it out or keep it small. */
export function applyTemplateHasPhoto(template: ApplyTemplate) {
  return !['plain', 'frame', 'line'].includes(template);
}

/** The accent, a soft tint of it for surfaces, and a dark tone for blocks with white text. */
export const APPLY_PALETTE_COLORS: Record<ApplyPalette, { accent: string; tint: string; dark: string }> = {
  pave: { accent: '#355d4c', tint: '#e6eeea', dark: '#1f332a' },
  sage: { accent: '#4f7a64', tint: '#e9f0eb', dark: '#243a2f' },
  ocean: { accent: '#2f6db5', tint: '#e7eff9', dark: '#17294a' },
  teal: { accent: '#1f7a78', tint: '#e2f1f0', dark: '#12302f' },
  night: { accent: '#b7791f', tint: '#f5efe2', dark: '#1d2735' },
  coral: { accent: '#c9553e', tint: '#fbeae5', dark: '#3d2420' },
  rose: { accent: '#b0466b', tint: '#f8e8ee', dark: '#37202a' },
  lavender: { accent: '#6b55b8', tint: '#efebfa', dark: '#2a2348' },
  mono: { accent: '#2b2b2b', tint: '#f0f0f0', dark: '#161616' },
};

/** A4 in points; the page is laid out at this size and scaled to the room there is. */
export const APPLY_PAGE = { width: 595, height: 842 } as const;
export const APPLY_PAGE_INK = '#1f2121';
export const APPLY_PAGE_MUTED = '#666b6b';
export const APPLY_SAGE_SIDE = 206;
export const APPLY_NIGHT_SIDE = 200;
export const APPLY_LETTER_BLOCK_HEADER = 96;

const SERIF = 'ui-serif, "New York", "Iowan Old Style", Georgia, "Times New Roman", serif';
const ROUNDED = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Inter", system-ui, sans-serif';
const INTER = '"Inter", ui-sans-serif, system-ui, sans-serif';

/** The white kept free at the top of a following page and at the bottom of every page, per design. */
export function applyPageMargins(template: ApplyTemplate, document: ApplyDocument): { top: number; bottom: number } {
  if (document === 'letter') return template === 'block' ? { top: 46, bottom: 46 } : { top: 54, bottom: 48 };
  switch (template) {
    case 'plain':
      return { top: 52, bottom: 44 };
    case 'frame':
      return { top: 56, bottom: 56 };
    case 'line':
      return { top: 50, bottom: 50 };
    case 'sage':
      return { top: 54, bottom: 44 };
    case 'night':
      return { top: 48, bottom: 44 };
    case 'block':
      return { top: 28, bottom: 28 };
    case 'coral':
      return { top: 52, bottom: 44 };
    default:
      return { top: 44, bottom: 44 };
  }
}

/** Where the line that explains the tick starts, at the foot of the last page: under the main column. */
export function applyNoteLeading(template: ApplyTemplate) {
  switch (template) {
    case 'plain':
      return 52;
    case 'frame':
      return 60;
    case 'line':
      return 48;
    case 'sage':
      return APPLY_SAGE_SIDE + 34;
    case 'night':
      return APPLY_NIGHT_SIDE + 32;
    case 'block':
      return 28;
    case 'halo':
      return 56;
    default:
      return 44;
  }
}

/** The colours and typefaces of a draft as CSS variables on its pages. */
export function applyThemeStyle(draft: Pick<ApplyDraft, 'template' | 'palette'>): Record<string, string> {
  const colors = APPLY_PALETTE_COLORS[draft.palette] ?? APPLY_PALETTE_COLORS.pave;
  const display = draft.template === 'sage' || draft.template === 'frame' ? SERIF : draft.template === 'coral' ? ROUNDED : INTER;
  const heading = draft.template === 'sage' ? SERIF : draft.template === 'coral' ? ROUNDED : INTER;
  return {
    '--ap-accent': colors.accent,
    '--ap-tint': colors.tint,
    '--ap-dark': colors.dark,
    '--ap-ink': APPLY_PAGE_INK,
    '--ap-muted': APPLY_PAGE_MUTED,
    '--ap-display': display,
    '--ap-heading': heading,
    '--ap-body': INTER,
  };
}
