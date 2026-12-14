/**
 * Magasool mail backend.
 *
 * POST /api/submit  { type: 'farmer' | 'buyer' | 'contact' | 'rfq', data: {...} }
 *   -> validates, then emails the enquiry to the right recipient via SMTP:
 *        farmer  -> FARMER_NOTIFY_EMAIL  (fallback: NOTIFY_EMAIL)
 *        buyer   -> BUYER_NOTIFY_EMAIL   (fallback: NOTIFY_EMAIL)
 *        contact -> CONTACT_NOTIFY_EMAIL (fallback: NOTIFY_EMAIL, BUYER_NOTIFY_EMAIL)
 *        rfq     -> RFQ_NOTIFY_EMAIL     (fallback: BUYER_NOTIFY_EMAIL, NOTIFY_EMAIL)
 *
 * SMTP is configured via environment variables (see .env.example).
 * If SMTP is not configured, a dev "json" transport is used so the form still
 * works locally — the email is logged to the console instead of being sent.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length
      ? { origin: allowedOrigins }
      : undefined, // allow any origin by default so local web & static deploys work
  ),
);
app.use(express.json({ limit: '100kb' }));

const PORT = Number(process.env.PORT || 3001);

// Form definitions: [key, label, required]
const FORMS = {
  farmer: {
    title: 'Farmer Enquiry',
    recipientEnv: ['FARMER_NOTIFY_EMAIL', 'NOTIFY_EMAIL'],
    replyToKey: null,
    subjectNameKey: 'name',
    fields: [
      ['name', 'Name', true],
      ['phone', 'Phone Number', true],
      ['address', 'Address', true],
      ['city', 'City', true],
      ['products', 'Products sold', true],
      ['landCents', 'Farming land (cents)', true],
      ['crops', 'What they grow', true],
    ],
  },
  buyer: {
    title: 'Buyer Enquiry',
    recipientEnv: ['BUYER_NOTIFY_EMAIL', 'NOTIFY_EMAIL'],
    replyToKey: 'email',
    subjectNameKey: 'name',
    fields: [
      ['name', 'Name', true],
      ['address', 'Address', true],
      ['phone', 'Phone Number', true],
      ['email', 'Email ID', true],
      ['products', 'Products needed', true],
      ['minQty', 'Minimum quantity needed', true],
    ],
  },
  contact: {
    title: 'Contact Query',
    recipientEnv: ['CONTACT_NOTIFY_EMAIL', 'NOTIFY_EMAIL', 'BUYER_NOTIFY_EMAIL'],
    replyToKey: null,
    subjectNameKey: 'name',
    fields: [
      ['name', 'Name', true],
      ['phone', 'Contact Number', true],
      ['queries', 'Your Query', true],
    ],
  },
  rfq: {
    title: 'Export RFQ Enquiry',
    recipientEnv: ['RFQ_NOTIFY_EMAIL', 'BUYER_NOTIFY_EMAIL', 'NOTIFY_EMAIL'],
    replyToKey: 'email',
    subjectNameKey: 'company',
    fields: [
      ['company', 'Company / Business Name', true],
      ['contactName', 'Contact Person', true],
      ['email', 'Business Email', true],
      ['phone', 'Mobile / WhatsApp Number', true],
      ['country', 'Country', false],
      ['prodCategory', 'Product Category', false],
      ['prodName', 'Product Name', true],
      ['quantity', 'Required Quantity', true],
      ['unit', 'Unit', false],
      ['frequency', 'Order Frequency', false],
      ['destCountry', 'Destination Country', false],
      ['destPort', 'Destination Port / City', false],
      ['packaging', 'Preferred Packaging', false],
      ['deliveryDate', 'Expected Delivery Date', false],
      ['qualityGrade', 'Quality / Grade Requirements', false],
      ['notes', 'Additional Notes', false],
    ],
  },
};

// --- SMTP transport -------------------------------------------------------
const smtpConfigured = Boolean(process.env.SMTP_HOST);
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpSecure =
  process.env.SMTP_SECURE !== undefined && process.env.SMTP_SECURE !== ''
    ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
    : smtpPort === 465;

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: smtpPort,
      secure: smtpSecure,
      auth:
        process.env.SMTP_USER || process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true }); // dev fallback: logs instead of sending

if (!smtpConfigured) {
  console.warn(
    '[magasool] ⚠ SMTP not configured — running in DEV mode. ' +
      'Submissions will be logged, not emailed. Set SMTP_* vars in .env to send real mail.',
  );
} else {
  transporter.verify().then(
    () => console.log(`[magasool] SMTP ready (${process.env.SMTP_HOST}:${smtpPort})`),
    (err) => console.error('[magasool] ⚠ SMTP verification failed:', err.message),
  );
}

// --- Helpers --------------------------------------------------------------
function cleanValue(raw) {
  const s = String(raw ?? '').trim();
  if (!s || /^select\s+/i.test(s)) return '';
  return s;
}

function resolveRecipient(form) {
  for (const envKey of form.recipientEnv) {
    const val = (process.env[envKey] || '').trim();
    if (val) return val;
  }
  return '';
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]),
  );
}

function buildBodies(form, data) {
  const rows = form.fields.map(([key, label]) => ({
    label,
    value: cleanValue(data[key]) || '—',
  }));

  const text = rows.map((r) => `${r.label}: ${r.value}`).join('\n');

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto">
    <div style="background:#1E7A3D;color:#fff;padding:18px 22px;border-radius:10px 10px 0 0">
      <h2 style="margin:0;font-size:18px">New ${escapeHtml(form.title)} — Magasool</h2>
    </div>
    <table style="width:100%;border-collapse:collapse;border:1px solid #E7EBE8;border-top:none">
      ${rows
        .map(
          (r, i) => `<tr style="background:${i % 2 ? '#F4FAF5' : '#fff'}">
            <td style="padding:10px 14px;font-weight:bold;color:#11331F;width:42%;vertical-align:top">${escapeHtml(
              r.label,
            )}</td>
            <td style="padding:10px 14px;color:#374151;white-space:pre-wrap">${escapeHtml(r.value)}</td>
          </tr>`,
        )
        .join('')}
    </table>
    <p style="color:#6B7280;font-size:12px;padding:12px 4px">Sent automatically from the Magasool website.</p>
  </div>`;

  return { text, html };
}

function validate(type, data) {
  const form = FORMS[type];
  if (!form) return 'Invalid form type';
  if (!data || typeof data !== 'object') return 'Missing form data';

  const missing = form.fields
    .filter(([key, , required]) => required && !cleanValue(data[key]))
    .map(([, label]) => label);
  if (missing.length) return `Missing required fields: ${missing.join(', ')}`;

  if (form.replyToKey) {
    const emailVal = cleanValue(data[form.replyToKey]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      return 'Invalid email address';
    }
  }
  return null;
}

// --- Routes ---------------------------------------------------------------
app.get('/health', (_req, res) =>
  res.json({ ok: true, smtp: smtpConfigured ? 'configured' : 'dev-mode' }),
);

app.post('/api/submit', async (req, res) => {
  try {
    const { type, data } = req.body || {};
    const error = validate(type, data);
    if (error) return res.status(400).json({ ok: false, error });

    const form = FORMS[type];
    const to = resolveRecipient(form);
    if (smtpConfigured && !to) {
      return res.status(500).json({
        ok: false,
        error: `No recipient configured for ${type} enquiries. Set NOTIFY_EMAIL in server/.env.`,
      });
    }

    const { text, html } = buildBodies(form, data);
    const subjectName = cleanValue(data[form.subjectNameKey]) || cleanValue(data.contactName) || 'Magasool';
    const subject = `New ${form.title} — ${subjectName}`;
    const replyTo = form.replyToKey ? cleanValue(data[form.replyToKey]) : undefined;

    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER || 'Magasool <no-reply@magasool.local>',
      to: to || 'dev@magasool.local',
      replyTo,
      subject,
      text,
      html,
    });

    if (!smtpConfigured) {
      console.log(`[magasool] DEV submission (${type}) →`, info.message);
    }

    return res.json({ ok: true, mode: smtpConfigured ? 'sent' : 'dev', messageId: info.messageId });
  } catch (e) {
    console.error('[magasool] submit error:', e);
    return res.status(500).json({ ok: false, error: 'Failed to send enquiry. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`[magasool] mail server listening on http://localhost:${PORT}`);
  console.log(
    `[magasool] recipients: rfq=${resolveRecipient(FORMS.rfq) || '(unset)'} | ` +
      `farmer=${resolveRecipient(FORMS.farmer) || '(unset)'} | ` +
      `buyer=${resolveRecipient(FORMS.buyer) || '(unset)'} | ` +
      `contact=${resolveRecipient(FORMS.contact) || '(unset)'}`,
  );
});
