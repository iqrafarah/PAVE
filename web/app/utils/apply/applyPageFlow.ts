// How a long CV or letter is cut into pages (iOS PageFlow). The document is laid out once as one long sheet; its
// columns ("regions") each flow on to the next page on their own, and a cut never goes through a block: an entry, a
// paragraph or a title stays whole, and a title stays with what follows it. What is in no region (the header) stays
// where it is, on the first page.

export interface PageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageBlock {
  frame: PageRect;
  keepsWithNext: boolean;
}

/** A surface behind blocks (a tile, a tinted column), drawn per page so a cut still has its corners and padding. */
export interface PagePanel {
  frame: PageRect;
  padding: number;
}

/** The part of a region that shows on one page: `from..to` on the long sheet, drawn with its top at `top`. */
export interface PageSlice {
  region: number;
  page: number;
  x: number;
  width: number;
  from: number;
  to: number;
  top: number;
}

export interface PagePiece {
  panel: number;
  page: number;
  frame: PageRect;
}

export interface PageLayout {
  pages: number;
  slices: PageSlice[];
  pieces: PagePiece[];
}

/** More than this is no CV; it also stops a layout that cannot be cut from going on for ever. */
const MAXIMUM_PAGES = 6;

const maxY = (rect: PageRect) => rect.y + rect.height;
const midX = (rect: PageRect) => rect.x + rect.width / 2;
const midY = (rect: PageRect) => rect.y + rect.height / 2;

function contains(rect: PageRect, x: number, y: number, inset = 0) {
  return x >= rect.x - inset && x < rect.x + rect.width + inset && y >= rect.y - inset && y < rect.y + rect.height + inset;
}

/**
 * Where this page of a region ends: between the last block that fits and the first that does not, and above a title
 * that would be left alone at the bottom. A block taller than a page is cut where the page ends.
 */
function cutPoint(blocks: PageBlock[], from: number, limit: number, pageRoom: number) {
  const first = blocks.findIndex((block) => block.frame.y >= from - 0.5);
  if (first < 0) return limit;
  const crossing = blocks.findIndex((block, index) => index >= first && maxY(block.frame) > limit);
  if (crossing < 0 || blocks[crossing]!.frame.height > pageRoom) return limit;
  let index = crossing;
  while (index > first && blocks[index - 1]!.keepsWithNext) index -= 1;
  // A title and its block that do not fit together at the top of a page: the title stays, the block is cut.
  if (index === first && crossing > first) index = crossing;
  const cut = index > first ? (maxY(blocks[index - 1]!.frame) + blocks[index]!.frame.y) / 2 : blocks[index]!.frame.y - 4;
  return cut > from + 8 ? Math.min(cut, limit) : limit;
}

export function layoutPages(
  regions: PageRect[],
  blocks: PageBlock[],
  panels: PagePanel[],
  page: { width: number; height: number },
  topMargin: number,
  bottomMargin: number,
): PageLayout {
  const slices: PageSlice[] = [];
  const pieces: PagePiece[] = [];
  const placed = new Set<number>();

  regions.forEach((region, index) => {
    const mine = blocks.filter((block) => contains(region, midX(block.frame), midY(block.frame))).sort((a, b) => a.frame.y - b.frame.y);
    const myPanels = panels.map((panel, panelIndex) => ({ panel, panelIndex })).filter(({ panel }) => contains(region, midX(panel.frame), midY(panel.frame), 1));
    for (const { panelIndex } of myPanels) placed.add(panelIndex);
    const reserve = Math.max(0, ...myPanels.map(({ panel }) => panel.padding));
    const lastBlock = mine[mine.length - 1];
    const contentEnd = Math.max(lastBlock ? maxY(lastBlock.frame) : maxY(region), ...myPanels.map(({ panel }) => maxY(panel.frame)), 0);
    let from = region.y;
    let top = region.y;
    const regionSlices: PageSlice[] = [];
    for (let pageIndex = 0; pageIndex < MAXIMUM_PAGES; pageIndex += 1) {
      const room = page.height - bottomMargin - top;
      const slice = (to: number): PageSlice => ({ region: index, page: pageIndex, x: region.x, width: region.width, from, to, top });
      if (contentEnd <= from + room + 0.5 || pageIndex === MAXIMUM_PAGES - 1) {
        regionSlices.push(slice(Math.min(maxY(region), from + page.height - top)));
        break;
      }
      const cut = cutPoint(mine, from, from + room - reserve, page.height - topMargin - bottomMargin - 2 * reserve);
      regionSlices.push(slice(cut));
      from = cut;
      const continued = myPanels.find(({ panel }) => panel.frame.y < cut - 0.5 && maxY(panel.frame) > cut + 0.5);
      top = topMargin + (continued?.panel.padding ?? 0);
    }
    for (const slice of regionSlices) {
      const shift = slice.top - slice.from;
      for (const { panel, panelIndex } of myPanels) {
        if (!(maxY(panel.frame) > slice.from + 0.5 && panel.frame.y < slice.to - 0.5)) continue;
        const minY = panel.frame.y >= slice.from - 0.5 ? panel.frame.y : slice.from - panel.padding;
        const endY = maxY(panel.frame) <= slice.to + 0.5 ? maxY(panel.frame) : slice.to + panel.padding;
        pieces.push({ panel: panelIndex, page: slice.page, frame: { x: panel.frame.x, y: minY + shift, width: panel.frame.width, height: endY - minY } });
      }
    }
    slices.push(...regionSlices);
  });

  panels.forEach((panel, index) => {
    if (!placed.has(index)) pieces.push({ panel: index, page: 0, frame: panel.frame });
  });
  return { pages: Math.max(0, ...slices.map((slice) => slice.page)) + 1, slices, pieces };
}
