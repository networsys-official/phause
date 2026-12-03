import { z } from "zod";

export const formFieldTypes = [
  "text",
  "email",
  "phone",
  "tel",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "number",
  "date",
  "url",
] as const;

const TEXT_LIKE = ["text", "textarea", "email", "phone", "tel", "url"];

export const formFieldSchema = z.object({
  label: z.string().trim().min(1, "Field label is required."),
  key: z.string().trim().min(1, "Field key is required.").regex(/^[a-z][a-z0-9_]*$/, "Field keys must start with a letter and use snake_case (letters, numbers, and underscores only)."),
  type: z.enum(formFieldTypes),
  placeholder: z.string().default(""),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1, "Option cannot be empty.")).default([]),
  helpText: z.string().trim().max(300).optional(),
  minLength: z.number().int().min(0).max(5000).optional(),
  maxLength: z.number().int().min(1).max(5000).optional(),
  min: z.number().finite().optional(),
  max: z.number().finite().optional(),
  pattern: z.string().max(200).optional(),
  patternMessage: z.string().trim().max(200).optional(),
}).superRefine((field, ctx) => {
  if ((field.type === "select" || field.type === "radio") && field.options.length === 0) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Select and radio fields require at least one option." });
  }
  if (field.minLength !== undefined && field.maxLength !== undefined && field.minLength > field.maxLength) {
    ctx.addIssue({ code: "custom", path: ["minLength"], message: `${field.label}: minimum length cannot be larger than maximum length.` });
  }
  if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
    ctx.addIssue({ code: "custom", path: ["min"], message: `${field.label}: minimum value cannot be larger than maximum value.` });
  }
  if (field.pattern) {
    try {
      new RegExp(field.pattern);
    } catch {
      ctx.addIssue({ code: "custom", path: ["pattern"], message: `${field.label}: the custom pattern is not a valid expression.` });
    }
  }
});

export const cmsFormPlacementSchema = z.object({
  pageSlug: z.string().trim().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  pageVersion: z.number().int().positive(),
  position: z.enum(["top", "bottom", "after"]),
  afterBlockId: z.string().optional(),
}).superRefine((placement, ctx) => {
  if (placement.position === "after" && !placement.afterBlockId) {
    ctx.addIssue({ code: "custom", path: ["afterBlockId"], message: "Choose a block to place the form after." });
  }
});

function listIssues(value: { status: string; fields: Array<{ key: string }> }) {
  const issues: Array<{ path: Array<string | number>; message: string }> = [];
  const keys = value.fields.map((field) => field.key.toLowerCase());
  const duplicates = new Set(keys.filter((key, index) => keys.indexOf(key) !== index));
  if (duplicates.size > 0) {
    issues.push({ path: ["fields"], message: `Field keys must be unique: ${[...duplicates].join(", ")}.` });
  }
  if (value.status === "PUBLISHED" && value.fields.length === 0) {
    issues.push({ path: ["fields"], message: "A published form must contain at least one field." });
  }
  return issues;
}

export const cmsFormCreateSchema = z.object({
  name: z.string().trim().min(1, "Form name is required."),
  slug: z.string().trim().min(1, "Form slug is required.").max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  fields: z.array(formFieldSchema).default([]),
  placement: cmsFormPlacementSchema.optional(),
}).superRefine((value, ctx) => {
  for (const issue of listIssues(value)) ctx.addIssue({ code: "custom", ...issue });
  if (value.status === "DRAFT" && value.placement) {
    ctx.addIssue({ code: "custom", path: ["placement"], message: "Placement is applied only when publishing." });
  }
});

export const cmsFormUpdateSchema = z.object({
  id: z.string().trim().min(1, "Form id is required."),
  version: z.number().int().min(0),
  name: z.string().trim().min(1, "Form name is required."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  fields: z.array(formFieldSchema).default([]),
}).superRefine((value, ctx) => {
  for (const issue of listIssues(value)) ctx.addIssue({ code: "custom", ...issue });
});

/** The shape saved in the database. Rules that don't apply to the field type are dropped. */
export function toStoredField(field: CmsFormField) {
  const textLike = TEXT_LIKE.includes(field.type);
  const help = field.helpText?.trim();
  return {
    key: field.key,
    label: field.label,
    type: field.type === "phone" ? "tel" : field.type,
    placeholder: field.placeholder,
    ...(field.required ? { required: true } : {}),
    ...(field.type === "select" || field.type === "radio" ? { options: field.options } : {}),
    ...(help ? { helpText: help } : {}),
    ...(textLike && field.minLength !== undefined ? { minLength: field.minLength } : {}),
    ...(textLike && field.maxLength !== undefined ? { maxLength: field.maxLength } : {}),
    ...(field.type === "number" && field.min !== undefined ? { min: field.min } : {}),
    ...(field.type === "number" && field.max !== undefined ? { max: field.max } : {}),
    ...(textLike && field.pattern ? { pattern: field.pattern, ...(field.patternMessage?.trim() ? { patternMessage: field.patternMessage.trim() } : {}) } : {}),
  };
}

export type CmsFormField = z.infer<typeof formFieldSchema>;
export type CmsFormCreateValue = z.infer<typeof cmsFormCreateSchema>;
