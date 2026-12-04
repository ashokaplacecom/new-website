'use server';

import { z } from 'zod';
import { sendMail } from '@/app/api/_lib/mailer';
import { contactUsEmail } from '@/content/emails/templates/contact_us';

const contactSchema = z.object({
    fullName: z.string().min(2),
    email: z.string().email(),
    subject: z.string().min(3),
    message: z.string().min(20).max(2000),
});

export type ContactFormState =
    | { status: 'idle' }
    | { status: 'success' }
    | { status: 'error'; message: string };

function getOptionalString(source: unknown, key: string): string | undefined {
    if (source instanceof FormData) {
        const value = source.get(key);
        return typeof value === 'string' ? value : undefined;
    }
    if (source && typeof source === 'object') {
        const value = (source as Record<string, unknown>)[key];
        return typeof value === 'string' ? value : undefined;
    }
    return undefined;
}

export async function sendContactEmail(
    input: unknown
): Promise<ContactFormState> {
    // Validate
    const normalizedInput = {
        fullName: getOptionalString(input, 'fullName'),
        email: getOptionalString(input, 'email'),
        subject: getOptionalString(input, 'subject'),
        message: getOptionalString(input, 'message'),
    };

    const parsed = contactSchema.safeParse(normalizedInput);
    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data. Please check your inputs and try again.',
        };
    }

    const { fullName, email, subject, message } = parsed.data;

    const recipient = process.env.CONTACT_EMAIL_RECIPIENT || 'connect.placecom@ashoka.edu.in';

    const template = contactUsEmail({
        fullName,
        email,
        subject,
        message,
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
            fromAlias: 'PlaceCom Website',
        });

        return { status: 'success' };
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Unknown error occurred.';
        console.error('[sendContactEmail] Failed:', message);

        return {
            status: 'error',
            message: `Failed to send your message: ${message}`,
        };
    }
}
