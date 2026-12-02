import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

/** One action in a PaveMenu: the … of a conversation or a row, the + of a reply field. */
export interface PaveMenuItem {
  id: string;
  label: string;
  icon?: PaveAssetIconName;
  isDanger?: boolean;
  isDisabled?: boolean;
  /** Starts a new section under a line. */
  startsSection?: boolean;
}
