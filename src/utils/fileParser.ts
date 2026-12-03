import mammoth from 'mammoth';
import type { UploadedDocument } from '../types/coverLetter';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function parseUploadedDocument(
  file: File,
  allowedKind: 'resume' | 'format'
): Promise<UploadedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File is too large. Please upload a file under 10 MB.');
  }

  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isDocx =
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx');
  const isText =
    file.type.startsWith('text/') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md');

  if (allowedKind === 'format' && !isPdf && !isDocx && !isText) {
    throw new Error(
      'Please upload a PDF (.pdf), Word (.docx), or plain text (.txt / .md) format template.'
    );
  }

  if (allowedKind === 'resume' && !isPdf && !isDocx && !isText) {
    throw new Error(
      'Please upload a PDF (.pdf), Word (.docx), or plain text (.txt / .md) resume or CV.'
    );
  }

  const buffer = await file.arrayBuffer();

  if (isPdf) {
    return {
      name: file.name,
      mimeType: 'application/pdf',
      base64Data: arrayBufferToBase64(buffer),
      sizeBytes: file.size,
    };
  }

  if (isDocx) {
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const text = result.value.trim();
    if (!text) {
      throw new Error('No readable text was found inside that Word document.');
    }
    return {
      name: file.name,
      mimeType: 'text/plain',
      extractedText: text,
      sizeBytes: file.size,
    };
  }

  const decoder = new TextDecoder('utf-8');
  const text = decoder.decode(buffer).trim();
  if (!text) {
    throw new Error('The uploaded text file appears to be empty.');
  }

  return {
    name: file.name,
    mimeType: 'text/plain',
    extractedText: text,
    sizeBytes: file.size,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
