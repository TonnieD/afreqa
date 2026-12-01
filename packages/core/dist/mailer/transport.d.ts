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
/**
 * Returns true when SMTP transport is credibly configured for the current environment.
 * Never exposes host/credential values.
 */
export declare function isEmailConfigured(): boolean;
/**
 * Checks whether a recipient address is permitted by the optional EMAIL_ALLOWLIST env var.
 * If EMAIL_ALLOWLIST is unset or empty, all valid recipients are allowed.
 */
export declare function isEmailAllowed(to: string, allowlistEnv?: string | undefined): boolean;
export declare function sendEmail(options: SendEmailOptions): Promise<SendEmailResult>;
//# sourceMappingURL=transport.d.ts.map