import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { createReadStream } from 'node:fs';
import { Request } from 'express';

type FileKind = 'pdf' | 'ole' | 'ooxml-docx' | 'ooxml-xlsx' | 'ooxml-pptx' | 'text' | 'jpeg' | 'png' | 'gif' | 'webp';

const FILE_RULES: Record<string, { extensions: string[]; kind: FileKind }> = {
  'application/pdf': { extensions: ['.pdf'], kind: 'pdf' },
  'application/msword': { extensions: ['.doc'], kind: 'ole' },
  'application/vnd.ms-excel': { extensions: ['.xls'], kind: 'ole' },
  'application/vnd.ms-powerpoint': { extensions: ['.ppt'], kind: 'ole' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { extensions: ['.docx'], kind: 'ooxml-docx' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { extensions: ['.xlsx'], kind: 'ooxml-xlsx' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { extensions: ['.pptx'], kind: 'ooxml-pptx' },
  'text/plain': { extensions: ['.txt'], kind: 'text' },
  'text/csv': { extensions: ['.csv'], kind: 'text' },
  'image/jpeg': { extensions: ['.jpg', '.jpeg'], kind: 'jpeg' },
  'image/png': { extensions: ['.png'], kind: 'png' },
  'image/gif': { extensions: ['.gif'], kind: 'gif' },
  'image/webp': { extensions: ['.webp'], kind: 'webp' },
};

// Use a mounted persistent volume in deployments. Local development defaults to ./uploads.
const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads'));
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const rule = FILE_RULES[file.mimetype];
  const extension = path.extname(file.originalname).toLowerCase();

  if (rule && rule.extensions.includes(extension)) {
    cb(null, true);
  } else {
    cb(new Error('File type and extension are not supported. Upload a PDF, Office document, text/CSV file, or JPEG, PNG, GIF, or WebP image.'));
  }
};

const ZIP_EOCD = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
const ZIP_CENTRAL_ENTRY = Buffer.from([0x50, 0x4b, 0x01, 0x02]);

async function readZipEntries(filePath: string): Promise<Set<string> | null> {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const { size } = await handle.stat();
    const tailLength = Math.min(size, 65_557);
    const tail = Buffer.alloc(tailLength);
    await handle.read(tail, 0, tailLength, size - tailLength);
    const eocd = tail.lastIndexOf(ZIP_EOCD);
    if (eocd < 0 || eocd + 22 > tail.length) return null;

    const entryCount = tail.readUInt16LE(eocd + 10);
    const directorySize = tail.readUInt32LE(eocd + 12);
    const directoryOffset = tail.readUInt32LE(eocd + 16);
    if (entryCount === 0 || directorySize > 4 * 1024 * 1024 || directoryOffset + directorySize > size) return null;

    const directory = Buffer.alloc(directorySize);
    await handle.read(directory, 0, directorySize, directoryOffset);
    const entries = new Set<string>();
    let offset = 0;
    while (offset + 46 <= directory.length && directory.subarray(offset, offset + 4).equals(ZIP_CENTRAL_ENTRY)) {
      const nameLength = directory.readUInt16LE(offset + 28);
      const extraLength = directory.readUInt16LE(offset + 30);
      const commentLength = directory.readUInt16LE(offset + 32);
      const entryEnd = offset + 46 + nameLength + extraLength + commentLength;
      if (entryEnd > directory.length) return null;
      entries.add(directory.subarray(offset + 46, offset + 46 + nameLength).toString('utf8'));
      offset = entryEnd;
    }

    return entries.size === entryCount ? entries : null;
  } finally {
    await handle.close();
  }
}

async function isTextFile(filePath: string): Promise<boolean> {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;
  try {
    const handle = await fs.promises.open(filePath, 'r');
    const signature = Buffer.alloc(4);
    const { bytesRead } = await handle.read(signature, 0, signature.length, 0);
    await handle.close();
    const prefix = signature.subarray(0, bytesRead);
    // Do not accept common executable/archive signatures as text even if the
    // bytes happen to decode as UTF-8 and contain no control characters.
    if (prefix.subarray(0, 2).toString('ascii') === 'MZ'
      || prefix.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))
      || prefix.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return false;
    for await (const chunk of createReadStream(filePath)) {
      if (controlCharacters.test(decoder.decode(chunk, { stream: true }))) return false;
    }
    return !controlCharacters.test(decoder.decode());
  } catch {
    return false;
  }
}

export async function validateUploadedFile(file: Express.Multer.File): Promise<boolean> {
  const rule = FILE_RULES[file.mimetype];
  const extension = path.extname(file.originalname).toLowerCase();
  if (!rule || !rule.extensions.includes(extension)) return false;

  if (rule.kind === 'text') return isTextFile(file.path);

  if (rule.kind.startsWith('ooxml-')) {
    const entries = await readZipEntries(file.path);
    if (!entries?.has('[Content_Types].xml')) return false;
    const requiredEntries: Partial<Record<FileKind, string>> = {
      'ooxml-docx': 'word/document.xml',
      'ooxml-xlsx': 'xl/workbook.xml',
      'ooxml-pptx': 'ppt/presentation.xml',
    };
    const requiredEntry = requiredEntries[rule.kind];
    return Boolean(requiredEntry && entries.has(requiredEntry));
  }

  const handle = await fs.promises.open(file.path, 'r');
  try {
    const signature = Buffer.alloc(12);
    const { bytesRead } = await handle.read(signature, 0, signature.length, 0);
    const bytes = signature.subarray(0, bytesRead);
    switch (rule.kind) {
      case 'pdf': return bytes.subarray(0, 5).toString('ascii') === '%PDF-';
      case 'jpeg': return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      case 'png': return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      case 'gif': return ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'));
      case 'webp': return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
      case 'ole': return bytes.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
      default: return false;
    }
  } finally {
    await handle.close();
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

const PROFILE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
export const profileImageUpload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const rule = FILE_RULES[file.mimetype];
    const extension = path.extname(file.originalname).toLowerCase();
    if (PROFILE_IMAGE_TYPES.has(file.mimetype) && rule?.extensions.includes(extension)) cb(null, true);
    else cb(new Error('Profile images must be JPEG, PNG, GIF, or WebP files.'));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const UPLOADS_DIR_PATH = UPLOADS_DIR;
