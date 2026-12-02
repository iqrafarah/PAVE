// A CV and a motivation letter for one vacancy, in the shape iOS keeps it in `application_drafts.draft`
// (ios/PAVECore/.../Apply/ApplicationDraft.swift). The keys and the values are those of Swift's JSONEncoder, so a draft
// made on one platform opens on the other: every date is a number of seconds since 1 January 2001 (`SwiftDate`), and a
// key that has no value is left out.

/** Seconds since 2001-01-01T00:00:00Z, as Swift writes a `Date`. */
export type SwiftDate = number;

export type ApplyTemplate = 'plain' | 'frame' | 'line' | 'sage' | 'night' | 'column' | 'block' | 'coral' | 'halo' | 'tilt';
export type ApplyPalette = 'pave' | 'sage' | 'ocean' | 'teal' | 'night' | 'coral' | 'rose' | 'lavender' | 'mono';
export type ApplyTemplateStyle = 'business' | 'creative' | 'minimal' | 'elegant';
export type ApplyStatus = 'concept' | 'sent' | 'interview' | 'offer' | 'rejected';
export type ApplySectionKind = 'experience' | 'education' | 'certificates' | 'projects';
export type ApplyDocument = 'cv' | 'letter';

export interface ApplyRequirementLink {
  skill: string;
  requirement: string;
}

export interface ApplyVacancySalary {
  min: number;
  max: number;
  period: 'month' | 'year';
  currency: string;
  isEstimate: boolean;
}

/** The vacancy as iOS keeps it (PAVECore `Vacancy`). `own` is one the user entered. */
export interface ApplyVacancy {
  id: string;
  title: string;
  company: string;
  city?: string;
  employment?: string;
  salary?: ApplyVacancySalary;
  logoUrl?: string;
  url?: string;
  source: string;
  summary?: string;
  postedAt?: string;
  matches: ApplyRequirementLink[];
  skillGap: ApplyRequirementLink[];
}

export interface ApplyEntry {
  id: string;
  title: string;
  organisation: string;
  period: string;
  description: string;
  isVisible: boolean;
  sourceItemID?: string;
}

export interface ApplySection {
  kind: ApplySectionKind;
  isVisible: boolean;
  entries: ApplyEntry[];
}

export interface ApplyCv {
  name: string;
  headline: string;
  email: string;
  phone: string;
  city: string;
  profile: string;
  sections: ApplySection[];
  skills: string[];
}

export interface ApplyParagraph {
  id: string;
  text: string;
  sourceItemIDs: string[];
}

export interface ApplyLetter {
  salutation: string;
  paragraphs: ApplyParagraph[];
  closing: string;
  signature: string;
}

export interface ApplyStatusChange {
  status: ApplyStatus;
  date: SwiftDate;
}

export type ApplyPrepStep = 'rereadVacancy' | 'readAboutCompany' | 'practise' | 'questions' | 'route';

/** The demo's invitation for a first talk; nothing comes from a real employer. */
export interface ApplyInvitation {
  arrivesAt: SwiftDate;
  slots: SwiftDate[];
  chosen?: SwiftDate;
  isRead: boolean;
  done: ApplyPrepStep[];
}

export interface ApplyTracking {
  status: ApplyStatus;
  deadline?: SwiftDate;
  note: string;
  changedAt?: SwiftDate;
  history: ApplyStatusChange[];
  remindsMe: boolean;
  invitation?: ApplyInvitation;
}

export interface ApplyPracticeReport {
  verdict: string;
  strengths: string[];
  improve: string[];
  examples: { question: string; answer: string }[];
  madeAt: SwiftDate;
}

export interface ApplyDraft {
  vacancy: ApplyVacancy;
  template: ApplyTemplate;
  palette: ApplyPalette;
  showsPhoto: boolean;
  cv: ApplyCv;
  letter: ApplyLetter;
  focus?: string;
  showsVerified?: boolean;
  tracking?: ApplyTracking;
  practice?: ApplyPracticeReport[];
  updatedAt: SwiftDate;
}

/** A part of the CV or the letter that can be chosen and changed (iOS ApplicationBlock). */
export type ApplyBlock =
  | { kind: 'personal' }
  | { kind: 'profile' }
  | { kind: 'entry'; id: string }
  | { kind: 'skills' }
  | { kind: 'salutation' }
  | { kind: 'paragraph'; id: string }
  | { kind: 'closing' };

export type ApplyRewrite = 'shorter' | 'stronger' | 'english' | 'formal' | 'personal';

export type ApplyReason =
  | { kind: 'fits'; skills: string[] }
  | { kind: 'current' }
  | { kind: 'recent' }
  | { kind: 'education' }
  | { kind: 'oldAndUnrelated' }
  | { kind: 'forOnePage' };

export interface ApplyChoice {
  isOn: boolean;
  reason: ApplyReason;
}

export type ApplyCoverageState =
  | { kind: 'shown'; titles: string[] }
  | { kind: 'named' }
  | { kind: 'available'; entryIds: string[] }
  | { kind: 'missing' };

export interface ApplyRequirement {
  skill: string;
  text: string;
  state: ApplyCoverageState;
  isCovered: boolean;
}

export type ApplyTimelineKind =
  | { kind: 'status'; status: ApplyStatus }
  | { kind: 'invited' }
  | { kind: 'talk' }
  | { kind: 'deadline' }
  | { kind: 'shared'; recipient: string }
  | { kind: 'looked'; by: string | null; downloaded: boolean }
  | { kind: 'stoppedSharing'; recipient: string };

export interface ApplyTimelineEvent {
  id: string;
  date: Date;
  what: ApplyTimelineKind;
  isAhead: boolean;
}

export type ApplyDeadlineDistance = { kind: 'overdue'; days: number } | { kind: 'today' } | { kind: 'upcoming'; days: number };

/** What Ayla wrote (`ayla-document`); only the fields of the kind that was asked are filled. */
export interface ApplyWriting {
  profile?: string;
  headline?: string;
  entries?: { sourceItemID: string; text: string }[];
  questions?: { sourceItemID: string; text: string }[];
  salutation?: string;
  paragraphs?: { text: string; sourceItemIDs: string[] }[];
  closing?: string;
  text?: string;
}

export type ApplyQuestionState = { kind: 'open' } | { kind: 'working' } | { kind: 'done'; before: string } | { kind: 'skipped' };

/** A question from Ayla about one entry on the CV, with what the user answered. */
export interface ApplyQuestion {
  id: string;
  entryId: string;
  sourceItemID: string;
  title: string;
  text: string;
  answer: string;
  state: ApplyQuestionState;
  isKeeping: boolean;
  isKept: boolean;
}

/** The vacancy the user fills in to apply somewhere PAVE did not find (iOS OwnApplication). */
export interface ApplyOwnApplication {
  company: string;
  title: string;
  city: string;
  link: string;
  text: string;
}

/** `caps` capitals with a line, `serif` with a short bar, `pill`, `icon` in a circle, `quiet`, `centered`, `slash`. */
export type ApplyTitleStyle = 'caps' | 'serif' | 'pill' | 'icon' | 'quiet' | 'centered' | 'slash';

/** The dates at the right of the title, in a column on the left, on a timeline, or under the title. */
export type ApplyEntryStyle = 'dateRight' | 'dateLeft' | 'timeline' | 'stacked';

/** The steps of making an application, as iOS names them: Ontwerp, Inhoud, Schrijven. */
export type ApplyStepId = 'design' | 'content' | 'writing';
