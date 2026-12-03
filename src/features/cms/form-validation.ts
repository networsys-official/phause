/**
 * Field validation shared by the public form (browser) and the submit route (server).
 * Kept free of dependencies so it adds nothing to the browser bundle.
 */
export type ValidatableField = {
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
};

export const DEFAULT_MAX_LENGTH: Record<string, number> = {
  text: 500,
  url: 500,
  textarea: 5000,
  email: 254,
  phone: 40,
  tel: 40,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS = /^\+?[0-9\s\-().]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns an error message, or null when the value is acceptable. */
export function validateFieldValue(field: ValidatableField, raw: unknown): string | null {
  if (field.type === "checkbox") {
    if (raw !== undefined && raw !== null && typeof raw !== "boolean") return "Invalid value.";
    if (field.required && raw !== true) return `${field.label} is required.`;
    return null;
  }

  let value: string;
  if (raw === undefined || raw === null) value = "";
  else if (typeof raw === "string") value = raw.trim();
  else if (typeof raw === "number" && Number.isFinite(raw)) value = String(raw);
  else return "Invalid value.";

  if (value === "") return field.required ? `${field.label} is required.` : null;

  if (field.type === "number") {
    const n = Number(value);
    if (!Number.isFinite(n)) return "Enter a valid number.";
    if (field.min !== undefined && n < field.min) return `Enter a number of at least ${field.min}.`;
    if (field.max !== undefined && n > field.max) return `Enter a number no greater than ${field.max}.`;
    return null;
  }

  if (field.type === "date") {
    return DATE.test(value) && !Number.isNaN(Date.parse(value)) ? null : "Enter a valid date.";
  }

  if (field.type === "select" || field.type === "radio") {
    return (field.options ?? []).includes(value) ? null : "Choose one of the listed options.";
  }

  // Text-like fields: check length first so long input never reaches a regex.
  const max = field.maxLength ?? DEFAULT_MAX_LENGTH[field.type] ?? 500;
  if (value.length > max) return `Use ${max} characters or fewer.`;
  if (field.minLength !== undefined && value.length < field.minLength) {
    return `Use at least ${field.minLength} characters.`;
  }

  if (field.type === "email" && !EMAIL.test(value)) return "Enter a valid email address.";

  if (field.type === "phone" || field.type === "tel") {
    if (!PHONE_CHARS.test(value)) return "Use digits, +, spaces, dashes and brackets only.";
    const digits = value.replace(/\D/g, "").length;
    if (digits < 7 || digits > 15) return "Enter a phone number with 7 to 15 digits.";
  }

  if (field.type === "url") {
    try {
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("protocol");
    } catch {
      return "Enter a web address starting with http:// or https://.";
    }
  }

  if (field.pattern) {
    try {
      if (!new RegExp(field.pattern).test(value)) {
        return field.patternMessage?.trim() || "This value is not in the expected format.";
      }
    } catch {
      // An invalid pattern is ignored here; the editor refuses to save one.
    }
  }

  return null;
}
