import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Download,
  Eye,
  FileUp,
  Globe,
  Loader2,
  PenLine,
  Send,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react';
import { FormatPresetGallery } from './components/FormatPresetGallery';
import { LayoutControlsBar } from './components/LayoutControlsBar';
import { LetterPaper } from './components/LetterPaper';
import { SavedDraftsPanel } from './components/SavedDraftsPanel';
import { EMPTY_LETTER_PLACEHOLDER, FORMAT_PRESETS } from './data/presets';
import type {
  ExtractedJobDetails,
  LetterContent,
  LetterLayout,
  SavedDraft,
  UploadedDocument,
} from './types/coverLetter';
import { formatFileSize, parseUploadedDocument } from './utils/fileParser';
import {
  computeLetterStats,
  exportLetterAsPdf,
  letterToPlainText,
} from './utils/letterExport';

type NavSection = 'workspace' | 'formats' | 'drafts' | 'guide';

interface LetterSnapshot {
  content: LetterContent;
  layout: LetterLayout;
}

const DRAFTS_STORAGE_KEY = 'vellum_saved_drafts_v1';

const QUICK_FORMAT_REQUESTS = [
  'Switch to a serif font with centered letterhead',
  'Use a split two-column header with cobalt accent line',
  'Turn the core body into 3 scannable bullet points',
  'Shorten to under 240 words and tighten phrasing',
  'Make the tone warmer and more conversational',
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('workspace');

  // Resume / CV + Extra info
  const [resumeFile, setResumeFile] = useState<UploadedDocument | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [extraInfo, setExtraInfo] = useState('');
  const resumeInputRef = useRef<HTMLInputElement>(null);

  // Target Job (Text or URL)
  const [jobInputMode, setJobInputMode] = useState<'text' | 'url'>('text');
  const [jobText, setJobText] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [isFetchingJob, setIsFetchingJob] = useState(false);
  const [extractedJob, setExtractedJob] = useState<ExtractedJobDetails | null>(
    null
  );

  // Cover Letter Format (Choose 3 presets OR Upload PDF format)
  const [formatMode, setFormatMode] = useState<'preset' | 'pdf'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<
    'classic-executive' | 'modern-minimal' | 'editorial-narrative'
  >('modern-minimal');
  const [formatFile, setFormatFile] = useState<UploadedDocument | null>(null);
  const [formatInstructions, setFormatInstructions] = useState('');
  const formatInputRef = useRef<HTMLInputElement>(null);

  // Generated Letter State & Undo Stack
  const [letterContent, setLetterContent] = useState<LetterContent>(
    EMPTY_LETTER_PLACEHOLDER
  );
  const [letterLayout, setLetterLayout] = useState<LetterLayout>(
    FORMAT_PRESETS[1].layout
  );
  const [hasGenerated, setHasGenerated] = useState(false);
  const [tailoringHighlights, setTailoringHighlights] = useState<string[]>([]);
  const [history, setHistory] = useState<LetterSnapshot[]>([]);

  // Workspace Editing / Refinement Controls
  const [isEditing, setIsEditing] = useState(false);
  const [showLayoutControls, setShowLayoutControls] = useState(false);
  const [refinePrompt, setRefinePrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedRecently, setCopiedRecently] = useState(false);

  // Saved Drafts
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedDraft[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(savedDrafts));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [savedDrafts]);

  const stats = useMemo(
    () => computeLetterStats(letterContent),
    [letterContent]
  );

  const pushSnapshot = (content: LetterContent, layout: LetterLayout) => {
    setHistory((prev) => [...prev.slice(-14), { content, layout }]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setLetterContent(previous.content);
    setLetterLayout(previous.layout);
    setStatusMessage('Reverted to previous version.');
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const parsed = await parseUploadedDocument(file, 'resume');
      setResumeFile(parsed);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to read resume file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleFormatUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const parsed = await parseUploadedDocument(file, 'format');
      setFormatFile(parsed);
      setFormatMode('pdf');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to read format template file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleFetchJobUrl = async () => {
    if (!jobUrl.trim()) {
      setErrorMessage('Enter a job posting URL first.');
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setIsFetchingJob(true);

    try {
      const res = await fetch('/api/extract-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jobUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not read that job page.');
      }

      const job: ExtractedJobDetails = data.job;
      setExtractedJob(job);
      const formattedText = [
        `Role: ${job.roleTitle}`,
        `Company: ${job.companyName}`,
        job.location ? `Location: ${job.location}` : '',
        '',
        job.summary,
        '',
        job.keyRequirements.length
          ? `Key Requirements:\n- ${job.keyRequirements.join('\n- ')}`
          : '',
      ]
        .filter((line) => line !== undefined)
        .join('\n')
        .trim();

      setJobText(formattedText);
      setStatusMessage(
        `Extracted ${job.roleTitle} at ${job.companyName}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to extract job URL.'
      );
    } finally {
      setIsFetchingJob(false);
    }
  };

  const handleSelectPreset = (
    id: 'classic-executive' | 'modern-minimal' | 'editorial-narrative'
  ) => {
    setSelectedPresetId(id);
    setFormatMode('preset');
    const preset = FORMAT_PRESETS.find((p) => p.id === id);
    if (preset) {
      if (hasGenerated) {
        pushSnapshot(letterContent, letterLayout);
      }
      setLetterLayout(preset.layout);
      setStatusMessage(`Applied ${preset.name} format.`);
    }
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!resumeFile && !resumeText.trim()) {
      setErrorMessage(
        'Upload your resume/CV or paste your background details first.'
      );
      return;
    }

    if (jobInputMode === 'text' && !jobText.trim()) {
      setErrorMessage('Paste the target job description or switch to Job URL.');
      return;
    }

    if (jobInputMode === 'url' && !jobUrl.trim() && !jobText.trim()) {
      setErrorMessage('Enter the job page URL or paste the job description.');
      return;
    }

    if (formatMode === 'pdf' && !formatFile) {
      setErrorMessage(
        'Upload a PDF cover letter format template or switch to Choose Format.'
      );
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          resumeFile: resumeFile
            ? {
                name: resumeFile.name,
                mimeType: resumeFile.mimeType,
                base64Data: resumeFile.base64Data,
                extractedText: resumeFile.extractedText,
              }
            : undefined,
          extraInfo,
          jobText: jobInputMode === 'text' ? jobText : jobText,
          jobUrl: jobInputMode === 'url' ? jobUrl : '',
          formatMode,
          presetId: selectedPresetId,
          formatFile:
            formatMode === 'pdf' && formatFile
              ? {
                  name: formatFile.name,
                  mimeType: formatFile.mimeType,
                  base64Data: formatFile.base64Data,
                  extractedText: formatFile.extractedText,
                }
              : undefined,
          formatInstructions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate cover letter.');
      }

      if (hasGenerated) {
        pushSnapshot(letterContent, letterLayout);
      }

      setLetterContent(data.content);
      setLetterLayout(data.layout);
      setTailoringHighlights(data.tailoringHighlights || []);
      if (data.extractedJob) {
        setExtractedJob(data.extractedJob);
      }
      setHasGenerated(true);
      setIsEditing(false);
      setStatusMessage(
        formatMode === 'pdf'
          ? `Drafted in the ${data.layout.formatName} layout.`
          : `Drafted using ${data.layout.formatName}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Generation failed.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async (customInstruction?: string) => {
    const instructionToSend = (customInstruction ?? refinePrompt).trim();
    if (!instructionToSend) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsRefining(true);

    try {
      const res = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentContent: letterContent,
          currentLayout: letterLayout,
          instruction: instructionToSend,
          jobContext: jobText,
          extraContext: extraInfo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to apply format or edit request.');
      }

      pushSnapshot(letterContent, letterLayout);
      setLetterContent(data.content);
      setLetterLayout(data.layout);
      setHasGenerated(true);
      if (!customInstruction) {
        setRefinePrompt('');
      }
      setStatusMessage(data.changeSummary || 'Updated cover letter.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Refinement request failed.'
      );
    } finally {
      setIsRefining(false);
    }
  };

  const handleCopyText = async () => {
    const text = letterToPlainText(letterContent, letterLayout);
    await navigator.clipboard.writeText(text);
    setCopiedRecently(true);
    setStatusMessage('Copied cover letter text to clipboard.');
    setTimeout(() => setCopiedRecently(false), 2000);
  };

  const handleDownloadTxt = () => {
    const text = letterToPlainText(letterContent, letterLayout);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeCompany = (letterContent.companyName || 'Cover_Letter').replace(
      /[^a-z0-9]+/gi,
      '_'
    );
    a.download = `${safeCompany}_Cover_Letter.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveDraft = () => {
    const roleLabel =
      extractedJob?.roleTitle ||
      letterContent.subjectLine.replace(/^Application:\s*/i, '') ||
      'Tailored Cover Letter';
    const companyLabel = letterContent.companyName || 'Target Company';
    const newDraft: SavedDraft = {
      id: `draft-${Date.now()}`,
      title: `${roleLabel} — ${companyLabel}`,
      companyName: companyLabel,
      roleTitle: roleLabel,
      updatedAt: new Date().toISOString(),
      content: letterContent,
      layout: letterLayout,
      tailoringHighlights,
    };
    setSavedDrafts((prev) => [newDraft, ...prev]);
    setStatusMessage(`Saved "${newDraft.title}" to Drafts.`);
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    if (hasGenerated) {
      pushSnapshot(letterContent, letterLayout);
    }
    setLetterContent(draft.content);
    setLetterLayout(draft.layout);
    setTailoringHighlights(draft.tailoringHighlights || []);
    setHasGenerated(true);
    setActiveNav('workspace');
    setStatusMessage(`Loaded "${draft.title}".`);
  };

  const handleResetWorkspace = () => {
    setResumeFile(null);
    setResumeText('');
    setExtraInfo('');
    setJobText('');
    setJobUrl('');
    setExtractedJob(null);
    setFormatFile(null);
    setFormatInstructions('');
    setLetterContent(EMPTY_LETTER_PLACEHOLDER);
    setLetterLayout(FORMAT_PRESETS[1].layout);
    setSelectedPresetId('modern-minimal');
    setFormatMode('preset');
    setHasGenerated(false);
    setTailoringHighlights([]);
    setHistory([]);
    setIsEditing(false);
    setErrorMessage(null);
    setStatusMessage('Started a fresh cover letter workspace.');
    setActiveNav('workspace');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#09090B]">
      {/* TOP BAR CONTRACT: 3 ZONES SEPARATED BY gap-8 */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveNav('workspace')}
            className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vellum
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'workspace', label: 'Workspace' },
                { id: 'formats', label: 'Formats' },
                {
                  id: 'drafts',
                  label:
                    savedDrafts.length > 0
                      ? `Drafts (${savedDrafts.length})`
                      : 'Drafts',
                },
                { id: 'guide', label: 'Guide' },
              ] as Array<{ id: NavSection; label: string }>
            ).map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1D4ED8] text-zinc-950'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetWorkspace}
              className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Letter
            </button>
          </div>
        </div>
      </header>

      {/* SECONDARY MOBILE NAV */}
      <div className="flex md:hidden items-center gap-4 overflow-x-auto border-b border-zinc-200 bg-white px-6 py-2 text-xs font-medium">
        {(
          [
            { id: 'workspace', label: 'Workspace' },
            { id: 'formats', label: 'Formats' },
            { id: 'drafts', label: `Drafts (${savedDrafts.length})` },
            { id: 'guide', label: 'Guide' },
          ] as Array<{ id: NavSection; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveNav(item.id)}
            className={`whitespace-nowrap shrink-0 py-1 ${
              activeNav === item.id
                ? 'text-[#1D4ED8] font-semibold'
                : 'text-zinc-500'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* MAIN CONTENT */}
      {activeNav === 'drafts' && (
        <SavedDraftsPanel
          drafts={savedDrafts}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={(id) =>
            setSavedDrafts((prev) => prev.filter((d) => d.id !== id))
          }
          onBackToWorkspace={() => setActiveNav('workspace')}
        />
      )}

      {activeNav === 'formats' && (
        <section className="mx-auto max-w-6xl w-full px-6 py-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-950">
                Cover Letter Formats
              </h1>
              <p className="mt-1.5 text-sm text-zinc-600 max-w-2xl">
                Choose from three editorial presets when starting fresh, or upload any reference PDF cover letter in the workspace to match its layout automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('workspace')}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              Return to Workspace
            </button>
          </div>

          <FormatPresetGallery
            selectedPresetId={selectedPresetId}
            onSelectPreset={(id) => {
              handleSelectPreset(id);
              setActiveNav('workspace');
            }}
          />

          <div className="rounded-lg border border-zinc-200 bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-base font-semibold text-zinc-950">
                Have your own cover letter PDF format?
              </h2>
              <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
                Upload a PDF template you like—university career center formats, company templates, or a previous letter. Vellum inspects the header alignment, divider rules, font style, bullet usage, and paragraph cadence to generate your new letter in that same format.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormatMode('pdf');
                setActiveNav('workspace');
              }}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50 whitespace-nowrap shrink-0"
            >
              Upload PDF Format
            </button>
          </div>
        </section>
      )}

      {activeNav === 'guide' && (
        <section className="mx-auto max-w-4xl w-full px-6 py-10 space-y-8">
          <div className="border-b border-zinc-200 pb-6">
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-950">
              How Vellum Works
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600">
              Four straightforward steps from your resume and target posting to a print-ready PDF.
            </p>
          </div>

          <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-lg bg-white">
            {[
              {
                num: '01. Add Your Resume & Context',
                body: 'Upload your resume or CV as a PDF, Word (.docx), or text file—or paste it directly. Add optional notes such as a referral name, specific projects to highlight, or relocation context.',
              },
              {
                num: '02. Provide Job Description or URL',
                body: 'Paste the full job description text or switch to Job Page URL and let Vellum read public postings directly. You can inspect and edit the extracted requirements before generating.',
              },
              {
                num: '03. Match a PDF Format or Pick a Preset',
                body: 'Upload a reference PDF cover letter to mirror its layout, header alignment, font feel, and paragraph cadence—or pick between Classic Executive, Modern Minimal, and Editorial Narrative.',
              },
              {
                num: '04. Edit Directly or Ask for Format Changes',
                body: 'Click Edit Text to revise any line directly on the sheet, toggle manual typography and margin controls, or type natural instructions like "switch to a two-column header" or "turn paragraph two into bullets".',
              },
            ].map((step) => (
              <div key={step.num} className="p-6">
                <h2 className="text-base font-semibold text-zinc-950">
                  {step.num}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeNav === 'workspace' && (
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
          {/* LEFT STUDIO INPUT RAIL */}
          <aside className="w-full lg:w-[440px] xl:w-[470px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-white">
            <div className="divide-y divide-zinc-200">
              {/* 01. RESUME / CV & EXTRA INFO */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-zinc-950">
                    01. Resume or CV
                  </h2>
                  <button
                    type="button"
                    onClick={() => resumeInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    Upload PDF / DOCX
                  </button>
                  <input
                    ref={resumeInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md,application/pdf"
                    onChange={handleResumeUpload}
                    className="hidden"
                  />
                </div>

                {resumeFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-900 truncate">
                        {resumeFile.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        {resumeFile.mimeType === 'application/pdf'
                          ? 'PDF attached for multimodal reading'
                          : 'Text extracted'}{' '}
                        · {formatFileSize(resumeFile.sizeBytes)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResumeFile(null)}
                      className="rounded p-1 text-zinc-400 hover:text-zinc-700"
                      aria-label="Remove uploaded resume"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => resumeInputRef.current?.click()}
                    className="w-full rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-4 text-center hover:border-zinc-400 hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-zinc-800">
                      Drop or select your Resume / CV
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Supports PDF, DOCX, TXT, or Markdown up to 10 MB
                    </p>
                  </button>
                )}

                <div>
                  <label
                    htmlFor="resume-text"
                    className="block text-xs font-medium text-zinc-600 mb-1.5"
                  >
                    {resumeFile
                      ? 'Additional resume notes (optional)'
                      : 'Or paste resume / CV text'}
                  </label>
                  <textarea
                    id="resume-text"
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    rows={3}
                    placeholder="Paste your experience, education, key metrics, or skills..."
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="extra-info"
                    className="block text-xs font-medium text-zinc-600 mb-1.5"
                  >
                    Extra context & points to highlight
                  </label>
                  <textarea
                    id="extra-info"
                    value={extraInfo}
                    onChange={(e) => setExtraInfo(e.target.value)}
                    rows={2}
                    placeholder="Referral name, why this company, availability, or achievements not on your CV..."
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              {/* 02. TARGET JOB (TEXT OR URL) */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-zinc-950">
                    02. Target Role
                  </h2>
                  <div className="inline-flex rounded-lg bg-zinc-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setJobInputMode('text')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        jobInputMode === 'text'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Paste Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setJobInputMode('url')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        jobInputMode === 'url'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Job Page URL
                    </button>
                  </div>
                </div>

                {jobInputMode === 'url' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Globe className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                        <input
                          type="url"
                          value={jobUrl}
                          onChange={(e) => setJobUrl(e.target.value)}
                          placeholder="https://boards.greenhouse.io/company/jobs/..."
                          className="w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleFetchJobUrl}
                        disabled={isFetchingJob}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {isFetchingJob ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Reading...
                          </>
                        ) : (
                          'Fetch Job'
                        )}
                      </button>
                    </div>

                    {extractedJob && (
                      <div className="text-xs text-zinc-600">
                        <span className="font-medium text-zinc-900">
                          {extractedJob.roleTitle}
                        </span>
                        {' · '}
                        <span>{extractedJob.companyName}</span>
                        {extractedJob.location && (
                          <>
                            {' · '}
                            <span>{extractedJob.location}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="job-description"
                    className="block text-xs font-medium text-zinc-600 mb-1.5"
                  >
                    {jobInputMode === 'url'
                      ? 'Extracted job description (editable)'
                      : 'Job description'}
                  </label>
                  <textarea
                    id="job-description"
                    value={jobText}
                    onChange={(e) => setJobText(e.target.value)}
                    rows={4}
                    placeholder={
                      jobInputMode === 'url'
                        ? 'Click Fetch Job above to preview the extracted role details, or generate directly from the URL...'
                        : 'Paste the role responsibilities, qualifications, and company overview...'
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              {/* 03. COVER LETTER FORMAT */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-zinc-950">
                    03. Letter Format
                  </h2>
                  <div className="inline-flex rounded-lg bg-zinc-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setFormatMode('preset')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        formatMode === 'preset'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Choose Format
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormatMode('pdf')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        formatMode === 'pdf'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Upload PDF Format
                    </button>
                  </div>
                </div>

                {formatMode === 'preset' ? (
                  <FormatPresetGallery
                    selectedPresetId={selectedPresetId}
                    onSelectPreset={handleSelectPreset}
                    compact
                  />
                ) : (
                  <div className="space-y-3">
                    <input
                      ref={formatInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md,application/pdf"
                      onChange={handleFormatUpload}
                      className="hidden"
                    />
                    {formatFile ? (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1D4ED8]/40 bg-[#1D4ED8]/[0.03] px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-900 truncate">
                            {formatFile.name}
                          </p>
                          <p className="text-[11px] text-zinc-500 tabular-nums">
                            Format template ready ·{' '}
                            {formatFileSize(formatFile.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormatFile(null)}
                          className="rounded p-1 text-zinc-400 hover:text-zinc-700"
                          aria-label="Remove uploaded format template"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => formatInputRef.current?.click()}
                        className="w-full rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-5 text-center hover:border-[#1D4ED8]/60 hover:bg-zinc-50 transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-medium text-zinc-800">
                          Upload your reference cover letter PDF
                        </p>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          Vellum will mirror its header alignment, typography, spacing, and structure
                        </p>
                      </button>
                    )}

                    <div>
                      <label
                        htmlFor="format-notes"
                        className="block text-xs font-medium text-zinc-600 mb-1.5"
                      >
                        Optional format notes
                      </label>
                      <input
                        id="format-notes"
                        type="text"
                        value={formatInstructions}
                        onChange={(e) => setFormatInstructions(e.target.value)}
                        placeholder="e.g. Keep to 3 paragraphs, no bullet points, formal tone"
                        className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* GENERATE ACTION */}
              <div className="p-6 bg-zinc-50/60 space-y-3">
                {errorMessage && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Crafting Tailored Letter...
                    </>
                  ) : hasGenerated ? (
                    'Regenerate Cover Letter'
                  ) : (
                    'Generate Cover Letter'
                  )}
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT DOCUMENT STAGE */}
          <section className="flex-1 min-w-0 flex flex-col bg-[#F4F4F5]/75">
            {/* STAGE TOOLBAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-zinc-900">
                  {letterLayout.formatName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{stats.wordCount} words</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {stats.paragraphCount} sections
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{stats.readMinutes} min read</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Undo
                  </button>
                )}

                <div className="inline-flex rounded-lg bg-zinc-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      !isEditing
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      isEditing
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Edit Text
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLayoutControls((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    showLayoutControls
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#1D4ED8]'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Layout
                </button>

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Save
                </button>

                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                >
                  {copiedRecently ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                >
                  .TXT
                </button>

                <button
                  type="button"
                  onClick={() => exportLetterAsPdf(letterContent, letterLayout)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
              </div>
            </div>

            {showLayoutControls && (
              <LayoutControlsBar
                layout={letterLayout}
                onChangeLayout={(updated) => {
                  pushSnapshot(letterContent, letterLayout);
                  setLetterLayout(updated);
                }}
              />
            )}

            {/* TAILORING & STATUS BANNER */}
            {(statusMessage || tailoringHighlights.length > 0) && (
              <div className="border-b border-zinc-200 bg-zinc-50 px-6 py-3 space-y-1.5">
                {statusMessage && (
                  <p className="text-xs font-medium text-zinc-800">
                    {statusMessage}
                  </p>
                )}
                {tailoringHighlights.length > 0 && (
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    <span className="font-medium text-zinc-800">
                      Tailoring alignment:{' '}
                    </span>
                    {tailoringHighlights.join(' · ')}
                  </p>
                )}
                {letterLayout.formatNotes && hasGenerated && (
                  <p className="text-[11px] text-zinc-500">
                    Format structure: {letterLayout.formatNotes}
                  </p>
                )}
              </div>
            )}

            {/* PAPER CANVAS */}
            <div className="flex-1 overflow-y-auto px-4 py-7 sm:px-8">
              <LetterPaper
                content={letterContent}
                layout={letterLayout}
                isEditing={isEditing}
                onChangeContent={setLetterContent}
              />
            </div>

            {/* NATURAL-LANGUAGE FORMAT & CONTENT REFINEMENT BAR */}
            <div className="border-t border-zinc-200 bg-white px-5 py-4">
              <div className="mx-auto max-w-[780px] space-y-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRefine();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={refinePrompt}
                    onChange={(e) => setRefinePrompt(e.target.value)}
                    placeholder="Ask Vellum to change format or wording (e.g., 'switch to serif with right-aligned date', 'make paragraph 2 bullets')..."
                    className="flex-1 rounded-lg border border-zinc-300 bg-zinc-50/70 px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isRefining || !refinePrompt.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isRefining ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Apply Change
                      </>
                    )}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-zinc-400 mr-1">
                    Quick adjustments:
                  </span>
                  {QUICK_FORMAT_REQUESTS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={isRefining}
                      onClick={() => handleRefine(suggestion)}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
