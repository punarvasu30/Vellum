import type { LetterLayout } from '../types/coverLetter';

interface LayoutControlsBarProps {
  layout: LetterLayout;
  onChangeLayout: (updated: LetterLayout) => void;
}

function SegmentedOption<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="block text-[11px] font-medium text-zinc-500">
        {label}
      </span>
      <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              value === opt.value
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LayoutControlsBar({
  layout,
  onChangeLayout,
}: LayoutControlsBarProps) {
  const update = <K extends keyof LetterLayout>(
    key: K,
    val: LetterLayout[K]
  ) => {
    onChangeLayout({ ...layout, [key]: val });
  };

  return (
    <div className="border-b border-zinc-200 bg-white px-5 py-3.5">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <SegmentedOption
          label="Typography"
          value={layout.fontStyle}
          options={[
            { value: 'sans', label: 'Sans' },
            { value: 'serif', label: 'Serif' },
            { value: 'editorial', label: 'Editorial' },
          ]}
          onChange={(v) => update('fontStyle', v)}
        />

        <SegmentedOption
          label="Header"
          value={layout.headerAlignment}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'center', label: 'Centered' },
            { value: 'split', label: 'Split' },
          ]}
          onChange={(v) => update('headerAlignment', v)}
        />

        <SegmentedOption
          label="Divider"
          value={layout.headerDivider}
          options={[
            { value: 'thin', label: 'Thin' },
            { value: 'double', label: 'Double' },
            { value: 'accent', label: 'Accent' },
            { value: 'none', label: 'None' },
          ]}
          onChange={(v) => update('headerDivider', v)}
        />

        <SegmentedOption
          label="Date"
          value={layout.dateAlignment}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'right', label: 'Right' },
          ]}
          onChange={(v) => update('dateAlignment', v)}
        />

        <SegmentedOption
          label="Margins"
          value={layout.margins}
          options={[
            { value: 'narrow', label: 'Narrow' },
            { value: 'standard', label: 'Standard' },
            { value: 'wide', label: 'Wide' },
          ]}
          onChange={(v) => update('margins', v)}
        />

        <SegmentedOption
          label="Spacing"
          value={layout.paragraphSpacing}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'comfortable', label: 'Balanced' },
            { value: 'airy', label: 'Airy' },
          ]}
          onChange={(v) => update('paragraphSpacing', v)}
        />

        <SegmentedOption
          label="Bullets"
          value={layout.bulletStyle}
          options={[
            { value: 'disc', label: 'Disc' },
            { value: 'dash', label: 'Dash' },
            { value: 'none', label: 'None' },
          ]}
          onChange={(v) => update('bulletStyle', v)}
        />

        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-zinc-500">
            Subject Line
          </span>
          <button
            type="button"
            onClick={() => update('showSubjectLine', !layout.showSubjectLine)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              layout.showSubjectLine
                ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#1D4ED8]'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {layout.showSubjectLine ? 'Shown' : 'Hidden'}
          </button>
        </div>
      </div>
    </div>
  );
}
