import { z } from "zod";

import { validateFieldValue } from "@/features/cms/form-validation";

export const publicFormFieldTypes = ["text", "email", "phone", "tel", "textarea", "select", "radio", "checkbox", "number", "date", "url"] as const;

export type PublicFormField = {
  key: string;
  label: string;
  type: (typeof publicFormFieldTypes)[number];
  placeholder?: string;
  required?: boolean;
  options?: string[];
  helpText?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
};

const PATTERN_TYPES = new Set(["text", "textarea", "email", "phone", "tel", "url"]);

export const publicFormFieldSchema = z.object({
  key: z.string().trim().min(1).regex(/^[a-z][a-z0-9_]*$/i),
  label: z.string().trim().min(1),
  type: z.enum(publicFormFieldTypes),
  placeholder: z.string().default(""),
  required: z.boolean().optional().default(false),
  options: z.array(z.string().trim().min(1)).optional().default([]),
  helpText: z.string().max(300).optional(),
  minLength: z.number().int().min(0).max(5000).optional(),
  maxLength: z.number().int().min(1).max(5000).optional(),
  min: z.number().finite().optional(),
  max: z.number().finite().optional(),
  pattern: z.string().max(200).optional(),
  patternMessage: z.string().max(200).optional(),
}).superRefine((field, ctx) => {
  if ((field.type === "select" || field.type === "radio") && (!field.options || field.options.length === 0)) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Select and radio fields require options." });
  }
  if (field.minLength !== undefined && field.maxLength !== undefined && field.minLength > field.maxLength) {
    ctx.addIssue({ code: "custom", path: ["minLength"], message: "Minimum length cannot be larger than maximum length." });
  }
  if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
    ctx.addIssue({ code: "custom", path: ["min"], message: "Minimum value cannot be larger than maximum value." });
  }
  if (field.pattern) {
    if (!PATTERN_TYPES.has(field.type)) {
      ctx.addIssue({ code: "custom", path: ["pattern"], message: "A custom pattern only works on text, email, phone, URL and textarea fields." });
    } else {
      try {
        new RegExp(field.pattern);
      } catch {
        ctx.addIssue({ code: "custom", path: ["pattern"], message: "The custom pattern is not a valid expression." });
      }
    }
  }
});

export const publicFormFieldsSchema = z.array(publicFormFieldSchema).superRefine((fields, ctx) => {
  const keys = fields.map((field) => field.key.toLowerCase());
  const duplicates = new Set(keys.filter((key, index) => keys.indexOf(key) !== index));
  if (duplicates.size > 0) {
    ctx.addIssue({ code: "custom", message: `Duplicate field keys: ${[...duplicates].join(", ")}.` });
  }
});

export function parsePublicFormFields(value: unknown): PublicFormField[] {
  return publicFormFieldsSchema.parse(value);
}

function normalizeValue(field: PublicFormField, raw: unknown) {
  if (field.type === "checkbox") return raw === true;
  if (raw === undefined || raw === null) return field.type === "number" ? undefined : "";
  const text = typeof raw === "string" ? raw.trim() : String(raw);
  if (field.type === "number") return text === "" ? undefined : Number(text);
  return text;
}

export function buildPublicFormSubmissionSchema(fields: PublicFormField[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    shape[field.key] = z
      .unknown()
      .superRefine((raw, ctx) => {
        const message = validateFieldValue(field, raw);
        if (message) ctx.addIssue({ code: "custom", message });
      })
      .transform((raw) => normalizeValue(field, raw));
  }

  const strict = z.object(shape).strict();

  // A missing key is treated as an empty value, so "required" is always enforced.
  return z.preprocess((input) => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) return input;
    const filled: Record<string, unknown> = { ...(input as Record<string, unknown>) };
    for (const field of fields) if (!(field.key in filled)) filled[field.key] = undefined;
    return filled;
  }, strict);
}

export function valuesForLead(values: Record<string, unknown>) {
  const first = (keys: string[]) => keys.map((key) => values[key]).find((value) => typeof value === "string" && value.trim()) as string | undefined;
  const name = first(["name", "fullName", "full_name"]);
  const email = first(["email", "workEmail", "work_email"]);
  const phone = first(["phone", "tel", "phoneNumber", "phone_number"]);
  const company = first(["company", "organisationName", "organizationName", "organisation_name", "organization_name"]);
  const directMessage = first(["message", "messageText", "enquiry", "comments"]);

  return {
    name,
    email,
    phone,
    company,
    message: directMessage ?? JSON.stringify(values),
  };
}
