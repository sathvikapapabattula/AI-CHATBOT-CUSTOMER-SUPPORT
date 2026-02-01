const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const IMAGE_TYPES = /^image\/(jpeg|png|gif|webp)$/;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB per image
const MAX_PDF_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_DOC_SIZE = 5 * 1024 * 1024;  // 5MB

/**
 * Process uploaded files: images -> base64 for Vision; PDF/DOCX/TXT -> extracted text.
 * Returns { imageParts: [{ data, mimeType }], extractedText: string }.
 */
async function processFiles(files) {
  if (!files || !Array.isArray(files) || files.length === 0) {
    return { imageParts: [], extractedText: '' };
  }

  const imageParts = [];
  const textParts = [];

  for (const file of files) {
    const buffer = file.buffer;
    const mimeType = (file.mimetype || '').toLowerCase();
    const originalName = file.originalname || '';

    if (IMAGE_TYPES.test(mimeType)) {
      if (buffer.length > MAX_IMAGE_SIZE) {
        console.warn(`Image ${originalName} skipped: too large (max 5MB)`);
        continue;
      }
      const base64 = buffer.toString('base64');
      const type = mimeType.replace('jpeg', 'jpg');
      imageParts.push({ data: base64, mimeType: type === 'jpg' ? 'image/jpeg' : type });
      continue;
    }

    if (mimeType === 'application/pdf') {
      if (buffer.length > MAX_PDF_SIZE) {
        console.warn(`PDF ${originalName} skipped: too large (max 10MB)`);
        continue;
      }
      try {
        const data = await pdfParse(buffer);
        if (data?.text?.trim()) textParts.push(`[PDF: ${originalName}]\n${data.text.trim()}`);
      } catch (err) {
        console.warn(`PDF ${originalName} parse error:`, err.message);
      }
      continue;
    }

    if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      originalName.toLowerCase().endsWith('.docx')
    ) {
      if (buffer.length > MAX_DOC_SIZE) {
        console.warn(`DOCX ${originalName} skipped: too large (max 5MB)`);
        continue;
      }
      try {
        const result = await mammoth.extractRawText({ buffer });
        if (result?.value?.trim()) textParts.push(`[Document: ${originalName}]\n${result.value.trim()}`);
      } catch (err) {
        console.warn(`DOCX ${originalName} parse error:`, err.message);
      }
      continue;
    }

    if (mimeType === 'text/plain' || originalName.toLowerCase().endsWith('.txt')) {
      try {
        const text = buffer.toString('utf8').trim();
        if (text) textParts.push(`[Text file: ${originalName}]\n${text}`);
      } catch (err) {
        console.warn(`TXT ${originalName} read error:`, err.message);
      }
    }
  }

  const extractedText = textParts.length > 0 ? '\n\n--- Attached document content ---\n\n' + textParts.join('\n\n') : '';
  return { imageParts, extractedText };
}

module.exports = { processFiles };
