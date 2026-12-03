export type FontStyle = 'serif' | 'sans' | 'editorial';
export type HeaderAlignment = 'left' | 'center' | 'split';
export type HeaderDivider = 'none' | 'thin' | 'double' | 'accent';
export type ParagraphSpacing = 'compact' | 'comfortable' | 'airy';
export type MarginSize = 'narrow' | 'standard' | 'wide';
export type BulletStyle = 'none' | 'disc' | 'dash';
export type SignatureStyle = 'formal' | 'minimal' | 'split';
export type PresetId =
  | 'classic-executive'
  | 'modern-minimal'
  | 'editorial-narrative'
  | 'custom-pdf';

export interface LetterLayout {
  presetId: PresetId;
  formatName: string;
  fontStyle: FontStyle;
  headerAlignment: HeaderAlignment;
  headerDivider: HeaderDivider;
  accentColor: string;
  dateAlignment: 'left' | 'right';
  recipientStyle: 'standard' | 'compact' | 'inline';
  paragraphSpacing: ParagraphSpacing;
  margins: MarginSize;
  showSubjectLine: boolean;
  bulletStyle: BulletStyle;
  signatureStyle: SignatureStyle;
  formatNotes: string;
}

export interface BodyBlock {
  id: string;
  type: 'paragraph' | 'bullets';
  text?: string;
  items?: string[];
}

export interface LetterContent {
  senderName: string;
  senderTitle: string;
  senderEmail: string;
  senderPhone: string;
  senderLocation: string;
  senderLinks: string;
  date: string;
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  companyAddress: string;
  subjectLine: string;
  salutation: string;
  openingParagraph: string;
  bodyBlocks: BodyBlock[];
  closingParagraph: string;
  signOff: string;
  signatureName: string;
}

export interface UploadedDocument {
  name: string;
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
  sizeBytes: number;
}

export interface ExtractedJobDetails {
  roleTitle: string;
  companyName: string;
  location: string;
  summary: string;
  keyRequirements: string[];
  sourceUrl?: string;
}

export interface SavedDraft {
  id: string;
  title: string;
  companyName: string;
  roleTitle: string;
  updatedAt: string;
  content: LetterContent;
  layout: LetterLayout;
  tailoringHighlights: string[];
}
