import { Plus, Trash2 } from 'lucide-react';
import type { BodyBlock, LetterContent, LetterLayout } from '../types/coverLetter';

interface LetterPaperProps {
  content: LetterContent;
  layout: LetterLayout;
  isEditing: boolean;
  onChangeContent: (updated: LetterContent) => void;
}

function AutoTextarea({
  value,
  onChange,
  className = '',
  placeholder = '',
  rows = 2,
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className={`w-full resize-y rounded border border-zinc-300 bg-zinc-50/70 px-2 py-1.5 text-inherit leading-inherit focus:border-[#1D4ED8] focus:bg-white focus:outline-none ${className}`}
    />
  );
}

function InlineInput({
  value,
  onChange,
  className = '',
  placeholder = '',
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded border border-zinc-300 bg-zinc-50/70 px-2 py-1 text-inherit focus:border-[#1D4ED8] focus:bg-white focus:outline-none ${className}`}
    />
  );
}

export function LetterPaper({
  content,
  layout,
  isEditing,
  onChangeContent,
}: LetterPaperProps) {
  const updateField = <K extends keyof LetterContent>(
    field: K,
    value: LetterContent[K]
  ) => {
    onChangeContent({ ...content, [field]: value });
  };

  const updateBlock = (index: number, updatedBlock: BodyBlock) => {
    const next = [...content.bodyBlocks];
    next[index] = updatedBlock;
    updateField('bodyBlocks', next);
  };

  const removeBlock = (index: number) => {
    const next = content.bodyBlocks.filter((_, i) => i !== index);
    updateField('bodyBlocks', next);
  };

  const addBlock = (type: 'paragraph' | 'bullets') => {
    const newBlock: BodyBlock =
      type === 'paragraph'
        ? {
            id: `block-${Date.now()}`,
            type: 'paragraph',
            text: '',
          }
        : {
            id: `block-${Date.now()}`,
            type: 'bullets',
            items: [''],
          };
    updateField('bodyBlocks', [...content.bodyBlocks, newBlock]);
  };

  const fontClass =
    layout.fontStyle === 'serif'
      ? 'font-[family-name:var(--font-serif-letter)]'
      : layout.fontStyle === 'editorial'
      ? 'font-[family-name:var(--font-serif-letter)]'
      : 'font-[family-name:var(--font-sans)]';

  const headingFontClass =
    layout.fontStyle === 'editorial'
      ? 'font-[family-name:var(--font-display)]'
      : fontClass;

  const paddingClass =
    layout.margins === 'narrow'
      ? 'px-8 py-8 sm:px-10 sm:py-10'
      : layout.margins === 'wide'
      ? 'px-10 py-10 sm:px-16 sm:py-14'
      : 'px-8 py-9 sm:px-12 sm:py-12';

  const spacingClass =
    layout.paragraphSpacing === 'compact'
      ? 'space-y-3 text-[14.5px] leading-[1.55]'
      : layout.paragraphSpacing === 'airy'
      ? 'space-y-5 text-[15.5px] leading-[1.75]'
      : 'space-y-4 text-[15px] leading-[1.65]';

  const accentColor = layout.accentColor || '#1D4ED8';

  const dividerStyle = (() => {
    if (layout.headerDivider === 'none') return 'pb-4';
    if (layout.headerDivider === 'double') {
      return 'pb-5 border-b-4 border-double border-zinc-800';
    }
    if (layout.headerDivider === 'accent') {
      return 'pb-5 border-b-2';
    }
    return 'pb-5 border-b border-zinc-200';
  })();

  const contactItems = [
    content.senderEmail,
    content.senderPhone,
    content.senderLocation,
  ].filter(Boolean);

  return (
    <article
      className={`mx-auto w-full max-w-[780px] rounded-sm border border-zinc-200 bg-white text-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${paddingClass} ${fontClass}`}
    >
      {/* SENDER HEADER */}
      <header
        className={`${dividerStyle} ${
          layout.headerAlignment === 'center' ? 'text-center' : ''
        }`}
        style={
          layout.headerDivider === 'accent'
            ? { borderBottomColor: accentColor }
            : undefined
        }
      >
        {isEditing ? (
          <div className="space-y-2 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <InlineInput
                value={content.senderName}
                onChange={(v) => updateField('senderName', v)}
                placeholder="Your Full Name"
                className="font-semibold text-base"
              />
              <InlineInput
                value={content.senderTitle}
                onChange={(v) => updateField('senderTitle', v)}
                placeholder="Role / Professional Title"
                className="text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <InlineInput
                value={content.senderEmail}
                onChange={(v) => updateField('senderEmail', v)}
                placeholder="Email"
              />
              <InlineInput
                value={content.senderPhone}
                onChange={(v) => updateField('senderPhone', v)}
                placeholder="Phone"
              />
              <InlineInput
                value={content.senderLocation}
                onChange={(v) => updateField('senderLocation', v)}
                placeholder="City, State"
              />
            </div>
            <InlineInput
              value={content.senderLinks}
              onChange={(v) => updateField('senderLinks', v)}
              placeholder="Portfolio / LinkedIn URLs"
              className="text-xs"
            />
          </div>
        ) : layout.headerAlignment === 'split' ? (
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h2
                className={`text-2xl font-semibold tracking-tight text-zinc-950 ${headingFontClass}`}
              >
                {content.senderName}
              </h2>
              {content.senderTitle && (
                <p
                  className="mt-0.5 text-sm font-medium"
                  style={{ color: accentColor }}
                >
                  {content.senderTitle}
                </p>
              )}
            </div>
            <div className="text-xs text-zinc-600 sm:text-right space-y-0.5">
              {contactItems.map((item, i) => (
                <p key={i}>{item}</p>
              ))}
              {content.senderLinks && (
                <p className="text-zinc-500">{content.senderLinks}</p>
              )}
            </div>
          </div>
        ) : (
          <div>
            <h2
              className={`text-2xl font-semibold tracking-tight text-zinc-950 ${headingFontClass}`}
            >
              {content.senderName}
            </h2>
            {content.senderTitle && (
              <p className="mt-0.5 text-sm text-zinc-600">{content.senderTitle}</p>
            )}
            {(contactItems.length > 0 || content.senderLinks) && (
              <p className="mt-1.5 text-xs text-zinc-500">
                {[...contactItems, content.senderLinks]
                  .filter(Boolean)
                  .join('  ·  ')}
              </p>
            )}
          </div>
        )}
      </header>

      {/* DATE & RECIPIENT */}
      <div className="mt-6 space-y-4 text-sm text-zinc-700">
        {isEditing ? (
          <div className="space-y-2">
            <InlineInput
              value={content.date}
              onChange={(v) => updateField('date', v)}
              placeholder="Date"
              className="text-sm max-w-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <InlineInput
                value={content.recipientName}
                onChange={(v) => updateField('recipientName', v)}
                placeholder="Recipient Name (e.g. Hiring Team)"
              />
              <InlineInput
                value={content.recipientTitle}
                onChange={(v) => updateField('recipientTitle', v)}
                placeholder="Recipient Title"
              />
              <InlineInput
                value={content.companyName}
                onChange={(v) => updateField('companyName', v)}
                placeholder="Company Name"
              />
              <InlineInput
                value={content.companyAddress}
                onChange={(v) => updateField('companyAddress', v)}
                placeholder="Company Location"
              />
            </div>
          </div>
        ) : (
          <>
            {content.date && (
              <p
                className={
                  layout.dateAlignment === 'right'
                    ? 'text-right text-zinc-600'
                    : 'text-zinc-600'
                }
              >
                {content.date}
              </p>
            )}

            {layout.recipientStyle === 'inline' ? (
              <p className="text-zinc-700">
                {[
                  content.recipientName,
                  content.recipientTitle,
                  content.companyName,
                  content.companyAddress,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            ) : (
              <div
                className={
                  layout.recipientStyle === 'compact'
                    ? 'leading-snug'
                    : 'leading-relaxed'
                }
              >
                {content.recipientName && (
                  <p className="font-medium text-zinc-900">
                    {content.recipientName}
                  </p>
                )}
                {content.recipientTitle && <p>{content.recipientTitle}</p>}
                {content.companyName && <p>{content.companyName}</p>}
                {content.companyAddress && (
                  <p className="text-zinc-500">{content.companyAddress}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* SUBJECT LINE */}
      {(layout.showSubjectLine || isEditing) && (
        <div className="mt-5">
          {isEditing ? (
            <InlineInput
              value={content.subjectLine}
              onChange={(v) => updateField('subjectLine', v)}
              placeholder="Subject line (optional)"
              className="text-sm font-medium"
            />
          ) : (
            content.subjectLine && (
              <p className="text-sm font-semibold text-zinc-950">
                Re: {content.subjectLine.replace(/^Re:\s*/i, '')}
              </p>
            )
          )}
        </div>
      )}

      {/* LETTER BODY */}
      <div className={`mt-6 text-zinc-800 ${spacingClass}`}>
        {isEditing ? (
          <InlineInput
            value={content.salutation}
            onChange={(v) => updateField('salutation', v)}
            placeholder="Salutation (e.g. Dear Hiring Team,)"
          />
        ) : (
          <p className="text-zinc-900">{content.salutation}</p>
        )}

        {isEditing ? (
          <AutoTextarea
            value={content.openingParagraph}
            onChange={(v) => updateField('openingParagraph', v)}
            placeholder="Opening paragraph..."
            rows={3}
          />
        ) : (
          <p>{content.openingParagraph}</p>
        )}

        {content.bodyBlocks.map((block, index) => {
          if (block.type === 'bullets') {
            const items = block.items || [];
            if (isEditing) {
              return (
                <div
                  key={block.id || index}
                  className="rounded border border-zinc-200 bg-zinc-50/60 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                    <span>Bullet Highlights</span>
                    <button
                      type="button"
                      onClick={() => removeBlock(index)}
                      className="inline-flex items-center gap-1 text-zinc-500 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  {items.map((item, itemIdx) => (
                    <div key={itemIdx} className="flex items-start gap-2">
                      <span className="mt-2 text-zinc-400">•</span>
                      <AutoTextarea
                        value={item}
                        onChange={(val) => {
                          const nextItems = [...items];
                          nextItems[itemIdx] = val;
                          updateBlock(index, { ...block, items: nextItems });
                        }}
                        rows={2}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextItems = items.filter((_, j) => j !== itemIdx);
                          updateBlock(index, { ...block, items: nextItems });
                        }}
                        className="mt-2 text-zinc-400 hover:text-red-600"
                        aria-label="Remove bullet"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(index, { ...block, items: [...items, ''] })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add bullet point
                  </button>
                </div>
              );
            }

            return (
              <ul
                key={block.id || index}
                className="space-y-2 pl-5"
                style={{
                  listStyleType:
                    layout.bulletStyle === 'dash' ? 'none' : 'disc',
                }}
              >
                {items.filter(Boolean).map((item, itemIdx) => (
                  <li key={itemIdx} className="relative pl-1">
                    {layout.bulletStyle === 'dash' && (
                      <span
                        className="absolute -left-4 text-zinc-500"
                        aria-hidden="true"
                      >
                        –
                      </span>
                    )}
                    {item}
                  </li>
                ))}
              </ul>
            );
          }

          if (isEditing) {
            return (
              <div key={block.id || index} className="relative space-y-1">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeBlock(index)}
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove paragraph
                  </button>
                </div>
                <AutoTextarea
                  value={block.text || ''}
                  onChange={(val) =>
                    updateBlock(index, { ...block, text: val })
                  }
                  placeholder="Body paragraph..."
                  rows={4}
                />
              </div>
            );
          }

          return <p key={block.id || index}>{block.text}</p>;
        })}

        {isEditing && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => addBlock('paragraph')}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Paragraph
            </button>
            <button
              type="button"
              onClick={() => addBlock('bullets')}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Bullet List
            </button>
          </div>
        )}

        {isEditing ? (
          <AutoTextarea
            value={content.closingParagraph}
            onChange={(v) => updateField('closingParagraph', v)}
            placeholder="Closing paragraph..."
            rows={2}
          />
        ) : (
          <p>{content.closingParagraph}</p>
        )}

        {/* SIGNATURE */}
        <div className="pt-4">
          {isEditing ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md">
              <InlineInput
                value={content.signOff}
                onChange={(v) => updateField('signOff', v)}
                placeholder="Sign-off (e.g. Sincerely,)"
              />
              <InlineInput
                value={content.signatureName}
                onChange={(v) => updateField('signatureName', v)}
                placeholder="Signature Name"
              />
            </div>
          ) : layout.signatureStyle === 'split' ? (
            <div className="flex items-baseline gap-8">
              <span className="text-zinc-600">{content.signOff}</span>
              <span className="font-semibold text-zinc-950">
                {content.signatureName}
              </span>
            </div>
          ) : (
            <div
              className={
                layout.signatureStyle === 'formal' ? 'space-y-6' : 'space-y-3'
              }
            >
              <p className="text-zinc-700">{content.signOff}</p>
              <p className="font-semibold text-zinc-950">
                {content.signatureName}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
