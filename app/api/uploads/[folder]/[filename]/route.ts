import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import {
    ALLOWED_UPLOAD_FOLDERS,
    CONTENT_TYPES_BY_EXTENSION,
    resolveSafeUploadPath,
} from '@/app/api/uploads/_storage';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ folder: string; filename: string }> }
) {
    const { folder, filename } = await context.params;

    if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
        return NextResponse.json({ error: 'Invalid upload folder' }, { status: 400 });
    }

    const resolvedPath = resolveSafeUploadPath(folder, filename);
    if (!resolvedPath) {
        return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
    }

    try {
        const fileStat = await stat(resolvedPath);
        if (!fileStat.isFile()) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        const fileBuffer = await readFile(resolvedPath);
        const ext = path.extname(filename).toLowerCase();
        const contentType = CONTENT_TYPES_BY_EXTENSION[ext] ?? 'application/octet-stream';
        const safeHeaderFilename = filename
            .replace(/[^\x20-\x7E]/g, '_')
            .replace(/["\\;\r\n]/g, '_');
        let encodedFilenameParam = '';
        try {
            encodedFilenameParam = `; filename*=UTF-8''${encodeURIComponent(filename)}`;
        } catch {
            encodedFilenameParam = '';
        }

        return new NextResponse(new Uint8Array(fileBuffer), {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': `inline; filename="${safeHeaderFilename}"${encodedFilenameParam}`,
                'X-Content-Type-Options': 'nosniff',
                'Cache-Control': 'private, max-age=3600',
                'Content-Length': String(fileBuffer.byteLength),
            },
        });
    } catch (err: unknown) {
        const code = (err as NodeJS.ErrnoException | null)?.code;
        if (code === 'ENOENT' || code === 'ENOTDIR') {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        console.error('[GET /api/uploads] Failed to read uploaded file:', err);
        return NextResponse.json({ error: 'Failed to read file' }, { status: 500 });
    }
}
