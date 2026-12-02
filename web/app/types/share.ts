import type { ApplyCv, ApplyLetter } from '~/types/apply';

// Profiel en delen, the owner's side (iOS PAVECore/Sharing). The same tables as the iPhone: profile_shares with
// profile_share_views, share_profiles and fair_applications.

/** Who a share is made for: what they usually need differs, so the selection starts from that. */
export type ShareTemplate = 'employer' | 'education' | 'municipality' | 'fair';

/** How long the recipient can look, in days (share_profiles.duration_days allows exactly these). */
export type ShareDays = 1 | 7 | 14 | 30 | 90;

export type ShareState = 'active' | 'paused' | 'revoked' | 'expired';

/** What the owner shows about themselves, kept with the share. */
export interface ShareProfile {
  name: string;
  headline?: string;
  email?: string;
  phone?: string;
  city?: string;
  summary?: string;
  /** The profile photo goes along: share-view signs a short-lived link to it. */
  showsPhoto?: boolean;
}

/** The pdfs a share of an application can take along. */
export type ShareDocumentKind = 'cv' | 'letter';

/** profile_shares.content, with the keys iOS writes. A share that was taken back keeps `{}`. */
export interface ShareContent {
  profile?: ShareProfile;
  cv?: ApplyCv;
  letter?: ApplyLetter;
  /** "cv" and "letter" to their path in the bucket profile-shares (made on the iPhone). */
  documents?: Record<string, string>;
  vacancyID?: string;
  /** Evidence shown briefly: no description and no skills. */
  brief?: string[];
  /** Evidence whose files the recipient may open. */
  files?: string[];
  /** Single files of that evidence that stay behind. */
  hiddenFiles?: string[];
}

/** One look at a share, as share-view wrote it down. */
export interface ShareLook {
  id: string;
  date: string;
  action: 'view' | 'download';
  /** What the visitor said about themselves, unchecked. */
  viewerName: string | null;
  viewerOrganisation: string | null;
}

export interface ProfileShare {
  id: string;
  code: string;
  title: string;
  recipientName: string;
  recipientOrganisation: string | null;
  purpose: string | null;
  template: ShareTemplate;
  itemIds: string[];
  content: ShareContent;
  allowsDownload: boolean;
  expiresAt: string;
  pausedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  /** Newest first. */
  looks: ShareLook[];
}

/** What the owner chose, to make a share from. */
export interface ShareDraft {
  title: string;
  recipientName: string;
  recipientOrganisation: string;
  purpose: string;
  template: ShareTemplate;
  itemIds: string[];
  content: ShareContent;
  allowsDownload: boolean;
  days: ShareDays;
}

/**
 * A selection ("Selecties", iOS SavedProfile, table share_profiles): what you chose once for a kind of recipient.
 * Keeping one shares nothing. An empty id is one that is not saved yet.
 */
export interface ShareSelection {
  id: string;
  name: string;
  template: ShareTemplate;
  itemIds: string[];
  briefIds: string[];
  headline: string;
  includesEmail: boolean;
  fileIds: string[];
  hiddenFileIds: string[];
  summary: string;
  /** Null keeps what fits the recipient. */
  days: ShareDays | null;
}

/** Where the share screen starts: your whole profile, a selection, or a kind of recipient without a selection. */
export type ShareStart =
  | { kind: 'profile' }
  | { kind: 'selection'; id: string }
  /** With who and how long already filled in when Ayla set it up (shareWith). */
  | { kind: 'template'; template: ShareTemplate; recipient?: string; days?: ShareDays }
  /** An application with its CV and letter (iOS QuickShareSheet.Start.application), by the id of its vacancy. */
  | { kind: 'application'; id: string; documents?: ShareDocumentKind[] };

/** What you left with a vacancy at the fair (fair_applications.card). */
export interface FairCard {
  name?: string;
  headline?: string;
  why?: string;
  pitch?: string;
  profileCode?: string;
}

/** An application left at the fair, and what the employer did with it. */
export interface FairApplication {
  id: string;
  employerSlug: string;
  employerName: string;
  vacancyId: string;
  vacancyTitle: string;
  card: FairCard;
  status: 'new' | 'invited' | 'declined';
  invitedFor: string | null;
  invitationMessage: string | null;
  answer: 'accepted' | 'declined' | null;
  createdAt: string;
}

/** One look in "Wie keek er", with the share it was a look at. */
export interface ShareTimelineEntry {
  look: ShareLook;
  share: ProfileShare;
  who: string;
  /** The visitor gave another name than the person you shared with. */
  namedThemselves: boolean;
}

export interface ShareTimelineDay {
  start: string;
  entries: ShareTimelineEntry[];
}
