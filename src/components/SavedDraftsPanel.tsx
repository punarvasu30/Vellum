import { ArrowUpRight, FileText, Trash2 } from 'lucide-react';
import type { SavedDraft } from '../types/coverLetter';

interface SavedDraftsPanelProps {
  drafts: SavedDraft[];
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onBackToWorkspace: () => void;
}

export function SavedDraftsPanel({
  drafts,
  onLoadDraft,
  onDeleteDraft,
  onBackToWorkspace,
}: SavedDraftsPanelProps) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-950">
            Saved Cover Letters
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Reopen any tailored draft to continue editing, change its format, or export a PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
        >
          Back to Workspace
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
          <FileText className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-3 text-base font-semibold text-zinc-900">
            No saved drafts yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
            Generate a cover letter in the workspace and click Save Draft to store versions for different roles and companies.
          </p>
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="mt-5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
          >
            Create First Letter
          </button>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {drafts.map((draft) => (
            <div
              key={draft.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50/70 transition-colors"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-950 truncate">
                  {draft.title}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span>{draft.companyName || 'Target Company'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{draft.layout.formatName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Saved{' '}
                    {new Date(draft.updatedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadDraft(draft)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 whitespace-nowrap"
                >
                  Open Draft
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(draft.id)}
                  className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                  aria-label={`Delete ${draft.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
