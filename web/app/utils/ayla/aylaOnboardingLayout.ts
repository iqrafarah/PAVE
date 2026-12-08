interface OnboardingCardLayout {
  width: number;
  height: number;
  cardHeight: number;
  unit: number;
  anchor: Pick<DOMRect, 'top' | 'right' | 'bottom'> | null;
}

export function onboardingCardPosition({ width, height, cardHeight, unit, anchor }: OnboardingCardLayout) {
  const margin = unit * 4;
  const gap = unit * 6;
  const maxWidth = unit * 110;
  const availableRight = anchor ? width - anchor.right - gap - margin : 0;
  const fitsBeside = anchor && availableRight >= Math.min(maxWidth, unit * 80);
  const cardWidth = Math.max(0, Math.min(maxWidth, fitsBeside ? availableRight : width - margin * 2));
  const left = fitsBeside ? anchor.right + gap : Math.max(margin, (width - cardWidth) / 2);
  const maxHeight = Math.max(0, height - margin * 2);
  const visibleHeight = Math.min(cardHeight, maxHeight);
  let desiredTop = (height - visibleHeight) / 2;
  if (anchor && fitsBeside) desiredTop = anchor.top - gap;
  else if (anchor && height - anchor.bottom - gap - margin >= cardHeight) desiredTop = anchor.bottom + gap;
  else if (anchor && anchor.top - gap - margin >= cardHeight) desiredTop = anchor.top - gap - cardHeight;
  const top = Math.max(margin, Math.min(desiredTop, height - visibleHeight - margin));
  return { left: `${left}px`, top: `${top}px`, width: `${cardWidth}px`, maxHeight: `${maxHeight}px` };
}
