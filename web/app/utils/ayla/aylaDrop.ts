// Pasting and dropping files in the chat's text field (docs/web-gelijktrekken.md, point 8).
export const AYLA_DROP_HINT = 'Laat los om het bestand toe te voegen';
export const AYLA_PASTED_PHOTO = 'Geplakte foto';

/** Whether something dragged over the page holds files (a dragged chat or text does not). */
export function holdsFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

/**
 * The files on the clipboard. A pasted screenshot is always called "image.png": it gets a name that says what it is,
 * numbered when there are more.
 */
export function pastedFiles(event: ClipboardEvent, namedSoFar: number) {
  const files = Array.from(event.clipboardData?.files ?? []);
  let count = namedSoFar;
  return files.map((file) => {
    if (!/^image\.[a-z]+$/i.test(file.name)) return file;
    count += 1;
    const extension = file.name.split('.').pop();
    return new File([file], `${AYLA_PASTED_PHOTO}${count > 1 ? ` ${count}` : ''}.${extension}`, { type: file.type });
  });
}
