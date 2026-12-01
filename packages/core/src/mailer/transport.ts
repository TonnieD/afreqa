import nodemailer from "nodemailer";
import { logger } from "../logger.js";

export type SendEmailStatus = "sent" | "skipped_allowlist" | "unconfigured";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  headers?: Record<string, string>;
}

export interface SendEmailResult {
  status: SendEmailStatus;
  messageId?: string;
  accepted?: string[];
  skippedAllowlist?: boolean;
  unconfigured?: boolean;
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || "").trim();
  const port = Number.parseInt(process.env.SMTP_PORT || "587", 10);
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const defaultFrom =
    (process.env.SMTP_FROM || process.env.EMAIL_FROM || "").trim() ||
    "Afreqa Nairobi <hello@afreqa.com>";
  return { host, port, user, pass, defaultFrom };
}

/**
 * Returns true when SMTP transport is credibly configured for the current environment.
 * Never exposes host/credential values.
 */
export function isEmailConfigured(): boolean {
  const { host, user, pass } = getSmtpConfig();
  if (!host) return false;

  const isLocalRelay = host === "localhost" || host === "127.0.0.1" || host === "mailpit";
  if (process.env.NODE_ENV === "production") {
    if (isLocalRelay) return false;
    return Boolean(user && pass);
  }

  return isLocalRelay || Boolean(user && pass);
}

/**
 * Checks whether a recipient address is permitted by the optional EMAIL_ALLOWLIST env var.
 * If EMAIL_ALLOWLIST is unset or empty, all valid recipients are allowed.
 */
export function isEmailAllowed(
  to: string,
  allowlistEnv: string | undefined = process.env.EMAIL_ALLOWLIST,
): boolean {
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

  return nodemailer.createTransport({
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

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  if (!isEmailAllowed(options.to)) {
    logger.info("Email skipped: reason=allowlist_blocked", {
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
    logger.warn("Email not sent: reason=mail_unconfigured", {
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
      text:
        options.text ||
        options.html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
      headers: options.headers,
    });

    logger.info("Email dispatched successfully", {
      reason: "sent",
      messageId: info.messageId,
    });

    return {
      status: "sent",
      messageId: info.messageId,
      accepted: Array.isArray(info.accepted) ? (info.accepted as string[]) : [],
    };
  } catch {
    logger.error("Failed to dispatch email: reason=smtp_error", {
      reason: "smtp_error",
    });
    throw new Error("smtp_error");
  }
}
