const nodemailer = require('nodemailer');
const logger = require('./logger');

let cachedTransporter = null;
let cachedKey = '';

function isSmtpConfigured() {
    const host = String(process.env.SMTP_HOST || '').trim();
    const user = String(process.env.SMTP_USER || '').trim();
    const pass = String(process.env.SMTP_PASS || '').trim();
    return Boolean(host && user && pass);
}

function getTransporter() {
    if (!isSmtpConfigured()) return null;

    const host = String(process.env.SMTP_HOST).trim();
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = String(process.env.SMTP_USER).trim();
    const pass = String(process.env.SMTP_PASS).trim();
    const configKey = `${host}|${port}|${secure}|${user}`;

    if (cachedTransporter && cachedKey === configKey) return cachedTransporter;

    cachedKey = configKey;
    cachedTransporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass }
    });
    return cachedTransporter;
}

async function sendPasswordResetEmail({ to, name, resetToken }) {
    const transporter = getTransporter();
    if (!transporter) {
        logger.warn('SMTP not configured; password reset email skipped', { recipient: to });
        return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    const frontendUrl = String(process.env.FRONTEND_URL || 'http://localhost:5173').trim().replace(/\/+$/, '');
    const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
    const from = String(process.env.EMAIL_FROM || process.env.SMTP_USER).trim();

    try {
        const info = await transporter.sendMail({
            from,
            to,
            subject: 'SurplusLink — Password Reset Request',
            text: `Hello ${name || 'Member'},\n\nWe received a request to reset your SurplusLink password. Use the link below within 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
            html: `<p>Hello ${name || 'Member'},</p><p>We received a request to reset your SurplusLink password. Click the link below within <strong>15 minutes</strong>:</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`
        });

        logger.info('Password reset email sent', { recipient: to, messageId: info.messageId });
        return { sent: true, messageId: info.messageId };
    } catch (err) {
        logger.error('Password reset email delivery failed', { recipient: to, error: err.message });
        return { sent: false, reason: 'SMTP_DELIVERY_FAILED', error: err.message };
    }
}

module.exports = {
    isSmtpConfigured,
    sendPasswordResetEmail
};
