import { Check } from 'lucide-react';
import { FORMAT_PRESETS } from '../data/presets';
import type { PresetId } from '../types/coverLetter';

interface FormatPresetGalleryProps {
  selectedPresetId: PresetId;
  onSelectPreset: (id: 'classic-executive' | 'modern-minimal' | 'editorial-narrative') => void;
  compact?: boolean;
}

function PresetThumbnail({ id }: { id: 'classic-executive' | 'modern-minimal' | 'editorial-narrative' }) {
  if (id === 'classic-executive') {
    return (
      <div className="h-24 w-full rounded border border-zinc-200 bg-white p-2.5 flex flex-col justify-between">
        <div className="flex flex-col items-center gap-1 border-b border-double border-zinc-400 pb-1.5">
          <div className="h-1.5 w-14 rounded-sm bg-zinc-800" />
          <div className="h-1 w-20 rounded-sm bg-zinc-300" />
        </div>
        <div className="space-y-1">
          <div className="h-1 w-10 rounded-sm bg-zinc-400" />
          <div className="h-1 w-full rounded-sm bg-zinc-200" />
          <div className="h-1 w-11/12 rounded-sm bg-zinc-200" />
          <div className="h-1 w-4/5 rounded-sm bg-zinc-200" />
        </div>
        <div className="h-1 w-8 rounded-sm bg-zinc-700" />
      </div>
    );
  }

  if (id === 'modern-minimal') {
    return (
      <div className="h-24 w-full rounded border border-zinc-200 bg-white p-2.5 flex flex-col justify-between">
        <div className="flex items-start justify-between border-b-2 border-[#1D4ED8] pb-1.5">
          <div className="space-y-1">
            <div className="h-1.5 w-12 rounded-sm bg-zinc-900" />
            <div className="h-1 w-9 rounded-sm bg-[#1D4ED8]/70" />
          </div>
          <div className="space-y-1 flex flex-col items-end">
            <div className="h-1 w-10 rounded-sm bg-zinc-300" />
            <div className="h-1 w-8 rounded-sm bg-zinc-300" />
          </div>
        </div>
        <div className="space-y-1">
          <div className="h-1 w-full rounded-sm bg-zinc-200" />
          <div className="flex items-center gap-1 pl-1">
            <div className="h-1 w-1 rounded-full bg-[#1D4ED8]" />
            <div className="h-1 w-16 rounded-sm bg-zinc-300" />
          </div>
          <div className="flex items-center gap-1 pl-1">
            <div className="h-1 w-1 rounded-full bg-[#1D4ED8]" />
            <div className="h-1 w-14 rounded-sm bg-zinc-300" />
          </div>
        </div>
        <div className="h-1 w-8 rounded-sm bg-zinc-800" />
      </div>
    );
  }

  return (
    <div className="h-24 w-full rounded border border-zinc-200 bg-white p-2.5 flex flex-col justify-between">
      <div className="space-y-1 border-b border-zinc-200 pb-1.5">
        <div className="h-2 w-16 rounded-sm bg-zinc-900" />
        <div className="h-1 w-20 rounded-sm bg-zinc-400" />
      </div>
      <div className="space-y-1.5">
        <div className="h-1 w-14 rounded-sm bg-zinc-500" />
        <div className="h-1 w-full rounded-sm bg-zinc-200" />
        <div className="h-1 w-10/12 rounded-sm bg-zinc-200" />
      </div>
      <div className="flex items-center gap-3">
        <div className="h-1 w-7 rounded-sm bg-zinc-400" />
        <div className="h-1 w-9 rounded-sm bg-zinc-800" />
      </div>
    </div>
  );
}

export function FormatPresetGallery({
  selectedPresetId,
  onSelectPreset,
  compact = false,
}: FormatPresetGalleryProps) {
  return (
    <div
      className={
        compact
          ? 'grid grid-cols-1 gap-2.5'
          : 'grid grid-cols-1 md:grid-cols-3 gap-4'
      }
    >
      {FORMAT_PRESETS.map((preset) => {
        const isSelected = selectedPresetId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            className={`group text-left rounded-lg border p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isSelected
                ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.03]'
                : 'border-zinc-200 bg-white hover:border-zinc-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={compact ? 'w-24 shrink-0' : 'hidden'}>
                <PresetThumbnail id={preset.id} />
              </div>
              <div className="min-w-0 flex-1">
                {!compact && (
                  <div className="mb-3">
                    <PresetThumbnail id={preset.id} />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-950 truncate">
                    {preset.name}
                  </span>
                  {isSelected && (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">{preset.subtitle}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  {preset.description}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
