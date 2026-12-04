import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { headers } from 'next/headers';

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadFolder = 'recruiters' | 'feedback';

export const ALLOWED_UPLOAD_FOLDERS: ReadonlySet<string> = new Set<UploadFolder>([
    'recruiters',
    'feedback',
]);

interface FolderPolicy {
    mimeTypesByExtension: Record<string, ReadonlySet<string>>;
    label: string;
}

const GENERIC_BINARY_MIMES = new Set(['application/octet-stream', '']);

const FOLDER_POLICIES: Record<UploadFolder, FolderPolicy> = {
    recruiters: {
        mimeTypesByExtension: {
            '.pdf': new Set(['application/pdf', ...GENERIC_BINARY_MIMES]),
            '.doc': new Set(['application/msword', ...GENERIC_BINARY_MIMES]),
            '.docx': new Set([
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                ...GENERIC_BINARY_MIMES,
            ]),
            '.txt': new Set(['text/plain', ...GENERIC_BINARY_MIMES]),
        },
        label: 'PDF, DOC, DOCX, or TXT',
    },
    feedback: {
        mimeTypesByExtension: {
            '.png': new Set(['image/png', ...GENERIC_BINARY_MIMES]),
            '.jpg': new Set(['image/jpeg', ...GENERIC_BINARY_MIMES]),
            '.jpeg': new Set(['image/jpeg', ...GENERIC_BINARY_MIMES]),
            '.webp': new Set(['image/webp', ...GENERIC_BINARY_MIMES]),
            '.gif': new Set(['image/gif', ...GENERIC_BINARY_MIMES]),
            '.pdf': new Set(['application/pdf', ...GENERIC_BINARY_MIMES]),
        },
        label: 'PNG, JPG, JPEG, WEBP, GIF, or PDF',
    },
};

export const CONTENT_TYPES_BY_EXTENSION: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
};

export class UploadValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'UploadValidationError';
    }
}

export function getUploadFolderDir(folder: UploadFolder): string {
    return path.resolve(process.cwd(), 'uploads', folder);
}

export function resolveSafeUploadPath(folder: string, filename: string): string | null {
    if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
        return null;
    }

    if (
        !filename ||
        filename === '.' ||
        filename === '..' ||
        filename !== path.basename(filename) ||
        filename.includes('..') ||
        filename.includes('/') ||
        filename.includes('\\') ||
        filename.includes('\0')
    ) {
        return null;
    }

    const allowedDir = getUploadFolderDir(folder as UploadFolder);
    const resolvedPath = path.resolve(allowedDir, filename);

    if (!resolvedPath.startsWith(allowedDir + path.sep)) {
        return null;
    }

    return resolvedPath;
}

const VALID_HOST_PATTERN =
    /^(\[[0-9a-fA-F:]+\]|[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*)(?::\d{1,5})?$/;

export async function resolveRequestOrigin(): Promise<string> {
    const envFallbackRaw = process.env.NEXTAUTH_URL || process.env.AUTH_URL || '';
    let envOrigin = 'http://localhost:3000';
    let envProto: 'http' | 'https' | null = null;

    if (envFallbackRaw) {
        try {
            const parsed = new URL(envFallbackRaw);
            envOrigin = parsed.origin;
            const p = parsed.protocol.replace(/:$/, '').toLowerCase();
            if (p === 'http' || p === 'https') {
                envProto = p;
            }
        } catch {
            // Ignore malformed fallback URL
        }
    }

    try {
        const headerList = await headers();
        const forwardedHost = headerList.get('x-forwarded-host')?.split(',')[0]?.trim();
        const host = forwardedHost || headerList.get('host')?.split(',')[0]?.trim();

        if (host && VALID_HOST_PATTERN.test(host)) {
            const forwardedProto = headerList
                .get('x-forwarded-proto')
                ?.split(',')[0]
                ?.trim()
                .toLowerCase();
            const hostWithoutPort = host.replace(/:\d+$/, '').toLowerCase();
            const isLocalHost =
                hostWithoutPort === 'localhost' ||
                hostWithoutPort.startsWith('127.0.0.1') ||
                hostWithoutPort === '[::1]';
            const proto =
                forwardedProto === 'http' || forwardedProto === 'https'
                    ? forwardedProto
                    : isLocalHost
                      ? 'http'
                      : envProto || 'http';
            try {
                return new URL(`${proto}://${host}`).origin;
            } catch {
                // Fall back to envOrigin if URL construction fails (e.g. invalid port or IPv6)
            }
        }
    } catch {
        // headers() throws outside a Next.js request scope; fall back to envOrigin
    }

    return envOrigin;
}

export async function saveUploadedFile(
    folder: UploadFolder,
    file: File
): Promise<{ filename: string; filePath: string; url: string }> {
    if (file.size <= 0) {
        throw new UploadValidationError('Uploaded file is empty.');
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        throw new UploadValidationError('File must be 5MB or smaller.');
    }

    const policy = FOLDER_POLICIES[folder];
    const baseName = path.basename(file.name || 'attachment');
    const ext = path.extname(baseName).toLowerCase();
    const mime = (file.type || '').split(';')[0].toLowerCase().trim();
    const allowedMimes = policy.mimeTypesByExtension[ext];

    if (!allowedMimes || !allowedMimes.has(mime)) {
        throw new UploadValidationError(
            `Unsupported file type. Please upload a ${policy.label} file.`
        );
    }

    const rawStem = path.basename(baseName, path.extname(baseName));
    const sanitizedStem =
        rawStem
            .replace(/[^a-zA-Z0-9._-]/g, '_')
            .replace(/\.{2,}/g, '_')
            .replace(/^\.+/, '')
            .slice(0, 60) || 'attachment';

    const filename = `${Date.now()}-${randomUUID()}-${sanitizedStem}${ext}`;
    const uploadDir = getUploadFolderDir(folder);
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const origin = await resolveRequestOrigin();
    const url = `${origin}/api/uploads/${folder}/${encodeURIComponent(filename)}`;

    return { filename, filePath, url };
}
