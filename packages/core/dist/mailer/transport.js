"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isEmailConfigured = isEmailConfigured;
exports.isEmailAllowed = isEmailAllowed;
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const logger_js_1 = require("../logger.js");
function getSmtpConfig() {
    const host = (process.env.SMTP_HOST || "").trim();
    const port = Number.parseInt(process.env.SMTP_PORT || "587", 10);
    const user = (process.env.SMTP_USER || "").trim();
    const pass = (process.env.SMTP_PASS || "").trim();
    const defaultFrom = (process.env.SMTP_FROM || process.env.EMAIL_FROM || "").trim() ||
        "Afreqa Nairobi <hello@afreqa.com>";
    return { host, port, user, pass, defaultFrom };
}
/**
 * Returns true when SMTP transport is credibly configured for the current environment.
 * Never exposes host/credential values.
 */
function isEmailConfigured() {
    const { host, user, pass } = getSmtpConfig();
    if (!host)
        return false;
    const isLocalRelay = host === "localhost" || host === "127.0.0.1" || host === "mailpit";
    if (process.env.NODE_ENV === "production") {
        if (isLocalRelay)
            return false;
        return Boolean(user && pass);
    }
    return isLocalRelay || Boolean(user && pass);
}
/**
 * Checks whether a recipient address is permitted by the optional EMAIL_ALLOWLIST env var.
 * If EMAIL_ALLOWLIST is unset or empty, all valid recipients are allowed.
 */
function isEmailAllowed(to, allowlistEnv = process.env.EMAIL_ALLOWLIST) {
    if (!allowlistEnv || !allowlistEnv.trim()) {
        return true;
    }
    const allowed = allowlistEnv
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
    if (allowed.length === 0) {
        return true;
    }
    return allowed.includes(to.trim().toLowerCase());
}
function createTransporter() {
    const { host, port, user, pass } = getSmtpConfig();
    const resolvedHost = host || "localhost";
    const resolvedPort = Number.isFinite(port) ? port : 587;
    const isImplicitTls = resolvedPort === 465;
    const isLocalMailpit = resolvedPort === 1025 && (resolvedHost === "localhost" || resolvedHost === "127.0.0.1" || resolvedHost === "mailpit");
    return nodemailer_1.default.createTransport({
        host: resolvedHost,
        port: resolvedPort,
        secure: isImplicitTls,
        requireTLS: !isImplicitTls && !isLocalMailpit,
        auth: user ? { user, pass } : undefined,
        tls: {
            rejectUnauthorized: process.env.NODE_ENV === "production",
        },
    });
}
async function sendEmail(options) {
    if (!isEmailAllowed(options.to)) {
        logger_js_1.logger.info("Email skipped: reason=allowlist_blocked", {
            reason: "allowlist_blocked",
        });
        return {
            status: "skipped_allowlist",
            messageId: "skipped-allowlist",
            accepted: [],
            skippedAllowlist: true,
        };
    }
    if (!isEmailConfigured()) {
        logger_js_1.logger.warn("Email not sent: reason=mail_unconfigured", {
            reason: "mail_unconfigured",
        });
        return {
            status: "unconfigured",
            accepted: [],
            unconfigured: true,
        };
    }
    const { defaultFrom } = getSmtpConfig();
    const transporter = createTransporter();
    try {
        const info = await transporter.sendMail({
            from: options.from || defaultFrom,
            to: options.to,
            subject: options.subject,
            html: options.html,
            text: options.text ||
                options.html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
            headers: options.headers,
        });
        logger_js_1.logger.info("Email dispatched successfully", {
            reason: "sent",
            messageId: info.messageId,
        });
        return {
            status: "sent",
            messageId: info.messageId,
            accepted: Array.isArray(info.accepted) ? info.accepted : [],
        };
    }
    catch {
        logger_js_1.logger.error("Failed to dispatch email: reason=smtp_error", {
            reason: "smtp_error",
        });
        throw new Error("smtp_error");
    }
}
//# sourceMappingURL=transport.js.map