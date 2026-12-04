'use server';

import { z } from 'zod';
import { sendMail } from '@/app/api/_lib/mailer';
import { recruiterInboundEmail } from '@/content/emails/templates/recruiter_inbound';
import { saveUploadedFile, UploadValidationError } from '@/app/api/uploads/_storage';

const recruiterSchema = z.object({
    fullName: z.string().min(2),
    email: z.string().email(),
    company: z.string().min(2),
    opportunityType: z.string().min(2),
    subject: z.string().optional(),
    message: z.string().optional().or(z.literal('')),
});

export type RecruiterFormState =
    | { status: 'idle' }
    | { status: 'success' }
    | { status: 'error'; message: string };

function getOptionalString(formData: FormData, key: string): string | undefined {
    const value = formData.get(key);
    return typeof value === 'string' ? value : undefined;
}

export async function sendRecruiterEmail(
    formData: FormData
): Promise<RecruiterFormState> {
    // Validate
    const input = {
        fullName: getOptionalString(formData, 'fullName'),
        email: getOptionalString(formData, 'email'),
        company: getOptionalString(formData, 'company'),
        opportunityType: getOptionalString(formData, 'opportunityType'),
        subject: getOptionalString(formData, 'subject'),
        message: getOptionalString(formData, 'message'),
    };

    const parsed = recruiterSchema.safeParse(input);
    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data. Please check your inputs and try again.',
        };
    }

    const { fullName, email, company, opportunityType, subject, message } = parsed.data;

    // Handle File Upload if present
    let attachmentUrl: string | null = null;
    const rawDocument = formData.get('document');
    const documentFile = rawDocument instanceof File ? rawDocument : null;

    if (documentFile && (documentFile.size > 0 || documentFile.name.trim().length > 0)) {
        try {
            const uploaded = await saveUploadedFile('recruiters', documentFile);
            attachmentUrl = uploaded.url;
        } catch (uploadErr: unknown) {
            if (uploadErr instanceof UploadValidationError) {
                return {
                    status: 'error',
                    message: uploadErr.message,
                };
            }
            console.error('[sendRecruiterEmail] File upload failed:', uploadErr);
            return {
                status: 'error',
                message: 'Failed to upload the document. Please try again or submit without it.',
            };
        }
    }

    const recipient = process.env.CONTACT_EMAIL_RECIPIENT || 'connect.placecom@ashoka.edu.in';

    const template = recruiterInboundEmail({
        fullName,
        email,
        company,
        opportunityType,
        subject,
        message: message ?? '',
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
            fromAlias: `${fullName} (${company})`,
        });

        return { status: 'success' };
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Unknown error occurred.';
        console.error('[sendRecruiterEmail] Failed:', message);

        return {
            status: 'error',
            message: `Failed to send your message: ${message}`,
        };
    }
}
