/**
 * Client-side inline form validation helper for `noValidate` forms.
 * Prevents native browser validation bubbles while keeping accessible
 * `aria-invalid`, `aria-describedby`, `aria-live`, and focus-first-invalid behavior.
 */
export function validateFormFields(form: HTMLFormElement): {
  valid: boolean;
  errors: Record<string, string>;
  firstMessage: string | null;
} {
  const errors: Record<string, string> = {};
  let firstInvalidEl: HTMLElement | null = null;
  let firstMessage: string | null = null;

  const elements = Array.from(form.elements) as Array<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >;

  for (const el of elements) {
    if (el.disabled || el.type === "hidden" || el.type === "submit" || el.type === "button") {
      continue;
    }

    const key = el.name || el.id || "";
    const val = (el.value || "").trim();
    let msg: string | null = null;

    if (el.hasAttribute("required") && !val) {
      msg = el.getAttribute("data-error-required") || "This field is required.";
    } else if (val && el instanceof HTMLInputElement) {
      if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        msg = "Enter a valid email address.";
      } else if (el.type === "url") {
        try {
          const parsed = new URL(val);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            msg = "Enter a valid URL starting with https://";
          }
        } catch {
          msg = "Enter a valid URL starting with https://";
        }
      }
    }

    if (msg) {
      if (key) errors[key] = msg;
      el.setAttribute("aria-invalid", "true");
      if (!firstInvalidEl) {
        firstInvalidEl = el;
        firstMessage = msg;
      }
    } else {
      el.removeAttribute("aria-invalid");
    }
  }

  if (firstInvalidEl) {
    firstInvalidEl.focus();
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstMessage,
  };
}
