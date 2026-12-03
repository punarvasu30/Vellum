import { jsPDF } from 'jspdf';
import type { LetterContent, LetterLayout } from '../types/coverLetter';

export function computeLetterStats(content: LetterContent): {
  wordCount: number;
  paragraphCount: number;
  readMinutes: number;
} {
  const parts: string[] = [
    content.openingParagraph,
    ...content.bodyBlocks.flatMap((block) =>
      block.type === 'bullets' ? block.items || [] : [block.text || '']
    ),
    content.closingParagraph,
  ].filter(Boolean);

  const fullText = parts.join(' ').trim();
  const words = fullText ? fullText.split(/\s+/).length : 0;
  const paragraphs =
    (content.openingParagraph.trim() ? 1 : 0) +
    content.bodyBlocks.length +
    (content.closingParagraph.trim() ? 1 : 0);
  const readMinutes = Math.max(1, Math.ceil(words / 220));

  return {
    wordCount: words,
    paragraphCount: paragraphs,
    readMinutes,
  };
}

export function letterToPlainText(
  content: LetterContent,
  layout: LetterLayout
): string {
  const lines: string[] = [];

  if (content.senderName) lines.push(content.senderName);
  if (content.senderTitle) lines.push(content.senderTitle);

  const contactLine = [
    content.senderEmail,
    content.senderPhone,
    content.senderLocation,
  ]
    .filter(Boolean)
    .join(' · ');
  if (contactLine) lines.push(contactLine);
  if (content.senderLinks) lines.push(content.senderLinks);

  lines.push('');
  if (content.date) lines.push(content.date);
  lines.push('');

  const recipientParts = [
    content.recipientName,
    content.recipientTitle,
    content.companyName,
    content.companyAddress,
  ].filter(Boolean);

  if (layout.recipientStyle === 'inline' && recipientParts.length > 0) {
    lines.push(recipientParts.join(', '));
  } else {
    recipientParts.forEach((p) => lines.push(p));
  }

  lines.push('');

  if (layout.showSubjectLine && content.subjectLine) {
    lines.push(`Re: ${content.subjectLine.replace(/^Re:\s*/i, '')}`);
    lines.push('');
  }

  if (content.salutation) {
    lines.push(content.salutation);
    lines.push('');
  }

  if (content.openingParagraph) {
    lines.push(content.openingParagraph);
    lines.push('');
  }

  const bulletPrefix = layout.bulletStyle === 'dash' ? '- ' : '• ';
  for (const block of content.bodyBlocks) {
    if (block.type === 'bullets' && block.items?.length) {
      for (const item of block.items) {
        if (item.trim()) lines.push(`${bulletPrefix}${item.trim()}`);
      }
      lines.push('');
    } else if (block.text?.trim()) {
      lines.push(block.text.trim());
      lines.push('');
    }
  }

  if (content.closingParagraph) {
    lines.push(content.closingParagraph);
    lines.push('');
  }

  if (content.signOff) lines.push(content.signOff);
  if (content.signatureName) lines.push(content.signatureName);

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [29, 78, 216];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [29, 78, 216];
  return [r, g, b];
}

export function exportLetterAsPdf(
  content: LetterContent,
  layout: LetterLayout
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 612pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 792pt

  const margin =
    layout.margins === 'narrow' ? 46 : layout.margins === 'wide' ? 76 : 60;
  const maxWidth = pageWidth - margin * 2;

  const pdfFont = layout.fontStyle === 'sans' ? 'helvetica' : 'times';
  const [accentR, accentG, accentB] = hexToRgb(layout.accentColor || '#1D4ED8');

  const paragraphGap =
    layout.paragraphSpacing === 'compact'
      ? 10
      : layout.paragraphSpacing === 'airy'
      ? 16
      : 13;
  const lineHeight =
    layout.paragraphSpacing === 'compact'
      ? 14.5
      : layout.paragraphSpacing === 'airy'
      ? 17
      : 15.5;

  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Header
  const contactItems = [
    content.senderEmail,
    content.senderPhone,
    content.senderLocation,
  ].filter(Boolean);

  if (layout.headerAlignment === 'center') {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(content.senderName || 'Applicant', pageWidth / 2, y, {
      align: 'center',
    });
    y += 16;

    if (content.senderTitle) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(71, 85, 105);
      doc.text(content.senderTitle, pageWidth / 2, y, { align: 'center' });
      y += 14;
    }

    if (contactItems.length > 0) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(82, 82, 91);
      doc.text(contactItems.join('  ·  '), pageWidth / 2, y, {
        align: 'center',
      });
      y += 12;
    }

    if (content.senderLinks) {
      doc.setFontSize(9);
      doc.text(content.senderLinks, pageWidth / 2, y, { align: 'center' });
      y += 12;
    }
  } else if (layout.headerAlignment === 'split') {
    const startY = y;
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(17);
    doc.setTextColor(15, 23, 42);
    doc.text(content.senderName || 'Applicant', margin, y);

    if (content.senderTitle) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(accentR, accentG, accentB);
      doc.text(content.senderTitle, margin, y + 15);
    }

    let rightY = startY;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(82, 82, 91);
    const rightLines = [...contactItems, content.senderLinks].filter(Boolean);
    for (const line of rightLines) {
      doc.text(line, pageWidth - margin, rightY, { align: 'right' });
      rightY += 12;
    }

    y = Math.max(startY + (content.senderTitle ? 28 : 18), rightY + 4);
  } else {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(content.senderName || 'Applicant', margin, y);
    y += 16;

    if (content.senderTitle) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(82, 82, 91);
      doc.text(content.senderTitle, margin, y);
      y += 14;
    }

    const combinedContact = [...contactItems, content.senderLinks]
      .filter(Boolean)
      .join('  ·  ');
    if (combinedContact) {
      doc.setFontSize(9.5);
      doc.setTextColor(82, 82, 91);
      doc.text(combinedContact, margin, y);
      y += 14;
    }
  }

  // Divider
  if (layout.headerDivider !== 'none') {
    y += 4;
    if (layout.headerDivider === 'accent') {
      doc.setDrawColor(accentR, accentG, accentB);
      doc.setLineWidth(1.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;
    } else if (layout.headerDivider === 'double') {
      doc.setDrawColor(39, 39, 42);
      doc.setLineWidth(1);
      doc.line(margin, y, pageWidth - margin, y);
      doc.setLineWidth(0.5);
      doc.line(margin, y + 3, pageWidth - margin, y + 3);
      y += 20;
    } else {
      doc.setDrawColor(212, 212, 216);
      doc.setLineWidth(0.75);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;
    }
  } else {
    y += 14;
  }

  // Date & Recipient
  doc.setFont(pdfFont, 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(63, 63, 70);

  if (content.date) {
    if (layout.dateAlignment === 'right') {
      doc.text(content.date, pageWidth - margin, y, { align: 'right' });
    } else {
      doc.text(content.date, margin, y);
    }
    y += layout.dateAlignment === 'right' ? 4 : 16;
  }

  const recipientLines = [
    content.recipientName,
    content.recipientTitle,
    content.companyName,
    content.companyAddress,
  ].filter(Boolean);

  if (layout.recipientStyle === 'inline' && recipientLines.length > 0) {
    const wrapped = doc.splitTextToSize(recipientLines.join(' · '), maxWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 14 + 12;
  } else if (recipientLines.length > 0) {
    for (const line of recipientLines) {
      doc.text(line, margin, y);
      y += layout.recipientStyle === 'compact' ? 13 : 14.5;
    }
    y += 12;
  }

  // Subject Line
  if (layout.showSubjectLine && content.subjectLine) {
    ensureSpace(22);
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const subj = `Re: ${content.subjectLine.replace(/^Re:\s*/i, '')}`;
    const wrappedSubj = doc.splitTextToSize(subj, maxWidth);
    doc.text(wrappedSubj, margin, y);
    y += wrappedSubj.length * 14 + 10;
  }

  // Salutation
  if (content.salutation) {
    ensureSpace(20);
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 24, 27);
    doc.text(content.salutation, margin, y);
    y += paragraphGap + 6;
  }

  const drawParagraph = (text: string) => {
    if (!text.trim()) return;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(39, 39, 42);
    const lines = doc.splitTextToSize(text.trim(), maxWidth) as string[];
    ensureSpace(lines.length * lineHeight + paragraphGap);
    doc.text(lines, margin, y);
    y += lines.length * lineHeight + paragraphGap;
  };

  drawParagraph(content.openingParagraph);

  for (const block of content.bodyBlocks) {
    if (block.type === 'bullets' && block.items?.length) {
      const bulletGlyph = layout.bulletStyle === 'dash' ? '–' : '•';
      const indent = 16;
      for (const item of block.items) {
        if (!item.trim()) continue;
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(39, 39, 42);
        const lines = doc.splitTextToSize(
          item.trim(),
          maxWidth - indent
        ) as string[];
        ensureSpace(lines.length * lineHeight + 6);
        doc.text(bulletGlyph, margin + 3, y);
        doc.text(lines, margin + indent, y);
        y += lines.length * lineHeight + 5;
      }
      y += paragraphGap - 4;
    } else if (block.text) {
      drawParagraph(block.text);
    }
  }

  drawParagraph(content.closingParagraph);

  // Signature
  ensureSpace(48);
  y += 6;
  doc.setFont(pdfFont, 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(39, 39, 42);

  if (layout.signatureStyle === 'split') {
    doc.text(content.signOff || 'Sincerely,', margin, y);
    doc.setFont(pdfFont, 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(
      content.signatureName || content.senderName,
      margin + 120,
      y
    );
  } else {
    doc.text(content.signOff || 'Sincerely,', margin, y);
    y += layout.signatureStyle === 'formal' ? 24 : 18;
    doc.setFont(pdfFont, 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(content.signatureName || content.senderName, margin, y);
  }

  const safeCompany = (content.companyName || 'Cover_Letter')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '');
  doc.save(`${safeCompany}_Cover_Letter.pdf`);
}
