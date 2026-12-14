import { FormType } from './fields';

/**
 * Base URL of the Magasool SMTP mail backend (`server/`).
 * Uses explicit dot-notation so Expo SDK 56 Metro inlines `EXPO_PUBLIC_API_URL` at build time.
 */
const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
export const MAIL_API_URL = rawApiUrl.replace(/\/+$/, '');

export type MailFormType = FormType | 'rfq';

export type MailSubmitResponse = {
  ok: boolean;
  mode?: 'sent' | 'dev';
  messageId?: string;
  error?: string;
};

/**
 * Send form submission data to the SMTP mail server (`POST /api/submit`).
 */
export async function sendFormMail(
  type: MailFormType,
  data: Record<string, string>,
): Promise<MailSubmitResponse> {
  try {
    const res = await fetch(`${MAIL_API_URL}/api/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data }),
    });

    const json = (await res.json().catch(() => ({}))) as Partial<MailSubmitResponse>;
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `Mail request failed (${res.status})`);
    }
    return json as MailSubmitResponse;
  } catch (e: any) {
    if (e?.message?.includes('Failed to fetch') || e?.message?.includes('Network request failed')) {
      throw new Error(
        `Could not reach the mail server (${MAIL_API_URL}). Please ensure the backend is running and try again.`,
      );
    }
    throw e instanceof Error ? e : new Error('Failed to send email. Please try again.');
  }
}
