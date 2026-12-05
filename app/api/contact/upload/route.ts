import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { MAX_FILE_BYTES, UPLOAD_TYPES } from '@/lib/contact';

export const dynamic = 'force-dynamic';

/**
 * Issues short-lived client tokens so the browser uploads attachments straight to the private
 * Blob store (no 4.5 MB function body limit). Only contact/feedback/… and contact/logo/… paths.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const form = pathname.match(/^contact\/(feedback|logo)\/[^/]+$/)?.[1] as 'feedback' | 'logo' | undefined;
        if (!form) throw new Error('invalid path');
        return {
          allowedContentTypes: UPLOAD_TYPES[form],
          maximumSizeInBytes: MAX_FILE_BYTES,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
