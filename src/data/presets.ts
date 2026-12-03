import type { LetterContent, LetterLayout } from '../types/coverLetter.ts';

export interface FormatPreset {
  id: 'classic-executive' | 'modern-minimal' | 'editorial-narrative';
  name: string;
  subtitle: string;
  description: string;
  bestFor: string;
  layout: LetterLayout;
}

export const FORMAT_PRESETS: FormatPreset[] = [
  {
    id: 'classic-executive',
    name: 'Classic Executive',
    subtitle: 'Centered Serif · Formal Cadence',
    description:
      'Traditional centered letterhead with double-hairline divider, formal recipient address block, and balanced 4-paragraph prose.',
    bestFor: 'Finance, legal, leadership, academia & enterprise roles',
    layout: {
      presetId: 'classic-executive',
      formatName: 'Classic Executive',
      fontStyle: 'serif',
      headerAlignment: 'center',
      headerDivider: 'double',
      accentColor: '#09090B',
      dateAlignment: 'left',
      recipientStyle: 'standard',
      paragraphSpacing: 'comfortable',
      margins: 'standard',
      showSubjectLine: false,
      bulletStyle: 'none',
      signatureStyle: 'formal',
      formatNotes:
        'Traditional business correspondence format with centered serif letterhead, standard left-aligned date and recipient block, and pure prose paragraphs.',
    },
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    subtitle: 'Split Sans · Impact Bullets',
    description:
      'Two-column header with cobalt accent rule, concise subject line, crisp sans-serif type, and scannable impact bullet highlights.',
    bestFor: 'Product, engineering, design & growth startups',
    layout: {
      presetId: 'modern-minimal',
      formatName: 'Modern Minimal',
      fontStyle: 'sans',
      headerAlignment: 'split',
      headerDivider: 'accent',
      accentColor: '#1D4ED8',
      dateAlignment: 'right',
      recipientStyle: 'compact',
      paragraphSpacing: 'compact',
      margins: 'standard',
      showSubjectLine: true,
      bulletStyle: 'disc',
      signatureStyle: 'minimal',
      formatNotes:
        'Contemporary two-column header with cobalt accent divider, right-aligned date, subject line, and a scannable 3-bullet evidence section.',
    },
  },
  {
    id: 'editorial-narrative',
    name: 'Editorial Narrative',
    subtitle: 'Left Masthead · Story-Driven',
    description:
      'Editorial display heading with generous whitespace, subtle hairline rule, and cohesive storytelling paragraphs with airy leading.',
    bestFor: 'Creative direction, strategy, journalism & consulting',
    layout: {
      presetId: 'editorial-narrative',
      formatName: 'Editorial Narrative',
      fontStyle: 'editorial',
      headerAlignment: 'left',
      headerDivider: 'thin',
      accentColor: '#18181B',
      dateAlignment: 'left',
      recipientStyle: 'inline',
      paragraphSpacing: 'airy',
      margins: 'wide',
      showSubjectLine: true,
      bulletStyle: 'dash',
      signatureStyle: 'split',
      formatNotes:
        'Editorial monograph layout pairing a Fraunces display masthead with wide margins, generous paragraph rhythm, and understated signature styling.',
    },
  },
];

export const EMPTY_LETTER_PLACEHOLDER: LetterContent = {
  senderName: 'Elena Vance',
  senderTitle: 'Senior Product Designer',
  senderEmail: 'elena.vance@example.com',
  senderPhone: '+1 (415) 555-0194',
  senderLocation: 'San Francisco, CA',
  senderLinks: 'linkedin.com/in/elenavance · elenavance.design',
  date: 'December 3, 2026',
  recipientName: 'Hiring Team',
  recipientTitle: 'Design Leadership',
  companyName: 'Northstar Systems',
  companyAddress: 'San Francisco, CA',
  subjectLine: 'Application: Staff Product Designer, Core Workflow',
  salutation: 'Dear Hiring Team,',
  openingParagraph:
    'Your cover letter will appear here once you add your resume, target job description or URL, and click Generate Cover Letter.',
  bodyBlocks: [
    {
      id: 'sample-1',
      type: 'paragraph',
      text: 'Upload a PDF sample cover letter if you want Vellum to mirror its exact layout, spacing, and structure—or choose from our Classic Executive, Modern Minimal, or Editorial Narrative presets.',
    },
    {
      id: 'sample-2',
      type: 'bullets',
      items: [
        'Matches your resume achievements directly against the job requirements',
        'Extracts role details automatically when you paste a job page URL',
        'Supports live click-to-edit revisions and natural-language format adjustments',
      ],
    },
  ],
  closingParagraph:
    'After generating, you can edit any line directly on the sheet, ask Vellum to change the format or tone, or export a clean PDF.',
  signOff: 'Sincerely,',
  signatureName: 'Elena Vance',
};
