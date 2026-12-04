'use server';

import { z } from 'zod';
import { sendMail } from '@/app/api/_lib/mailer';
import { feedbackInboundEmail } from '@/content/emails/templates/feedback_inbound';
import { saveUploadedFile, UploadValidationError } from '@/app/api/uploads/_storage';

const feedbackSchema = z.object({
    fullName: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    issueType: z.string().min(2),
    description: z.string().min(5),
});

export type FeedbackFormState =
    | { status: 'idle' }
    | { status: 'success' }
    | { status: 'error'; message: string };

function getOptionalString(formData: FormData, key: string): string | undefined {
    const value = formData.get(key);
    return typeof value === 'string' ? value : undefined;
}

export async function sendFeedbackEmail(
    formData: FormData
): Promise<FeedbackFormState> {
    const input = {
        fullName: getOptionalString(formData, 'fullName'),
        email: getOptionalString(formData, 'email'),
        issueType: getOptionalString(formData, 'issueType'),
        description: getOptionalString(formData, 'description'),
    };

    const parsed = feedbackSchema.safeParse(input);
    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data. Please check your inputs and try again.',
        };
    }

    const { fullName, email, issueType, description } = parsed.data;

    let attachmentUrl: string | null = null;
    const rawDocument = formData.get('document');
    const documentFile = rawDocument instanceof File ? rawDocument : null;

    if (documentFile && (documentFile.size > 0 || documentFile.name.trim().length > 0)) {
        try {
            const uploaded = await saveUploadedFile('feedback', documentFile);
            attachmentUrl = uploaded.url;
        } catch (uploadErr: unknown) {
            if (uploadErr instanceof UploadValidationError) {
                return {
                    status: 'error',
                    message: uploadErr.message,
                };
            }
            console.error('[sendFeedbackEmail] File upload failed:', uploadErr);
            return {
                status: 'error',
                message: 'Failed to upload the attachment. Please try again or submit without it.',
            };
        }
    }

    const recipient = process.env.CONTACT_EMAIL_RECIPIENT || 'connect.placecom@ashoka.edu.in';

    const template = feedbackInboundEmail({
        fullName: fullName || 'Anonymous',
        email: email || 'No email provided',
        issueType: issueType || 'General Feedback',
        description: description || '',
        attachmentUrl,
        submittedAt: new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'long',
            timeStyle: 'short',
        }),
    });

    try {
        await sendMail({
            to: recipient,
            template,
            fromAlias: `${fullName || 'Anonymous'} (Feedback)`,
        });

        return { status: 'success' };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error occurred.';
        console.error('[sendFeedbackEmail] Failed:', message);
        return { status: 'error', message: `Failed to send your feedback: ${message}` };
    }
}
