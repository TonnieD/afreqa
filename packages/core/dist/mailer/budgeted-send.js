"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBudgetedEmail = sendBudgetedEmail;
const client_js_1 = require("../db/client.js");
const transport_js_1 = require("./transport.js");
const budget_js_1 = require("./budget.js");
async function sendBudgetedEmail(options, priority, prismaClient = client_js_1.db, now = new Date()) {
    if (!(0, transport_js_1.isEmailAllowed)(options.to)) {
        return { status: "skipped_allowlist", messageId: "skipped-allowlist" };
    }
    if (!(0, transport_js_1.isEmailConfigured)()) {
        return { status: "unconfigured" };
    }
    const reservation = await (0, budget_js_1.reserveEmailBudget)(priority, now, prismaClient);
    if (!reservation.allowed) {
        return { status: "budget_exceeded" };
    }
    try {
        const res = await (0, transport_js_1.sendEmail)(options);
        if (res.status === "skipped_allowlist") {
            await (0, budget_js_1.releaseEmailBudget)(reservation.bucketHour, prismaClient).catch(() => { });
            return { status: "skipped_allowlist", messageId: res.messageId };
        }
        if (res.status === "unconfigured") {
            await (0, budget_js_1.releaseEmailBudget)(reservation.bucketHour, prismaClient).catch(() => { });
            return { status: "unconfigured" };
        }
        return { status: "sent", messageId: res.messageId };
    }
    catch (err) {
        await (0, budget_js_1.releaseEmailBudget)(reservation.bucketHour, prismaClient).catch(() => { });
        return {
            status: "failed",
            error: err instanceof Error ? err.message : "smtp_error",
        };
    }
}
//# sourceMappingURL=budgeted-send.js.map