import { z } from "zod";
import { minutesBetween } from "./time";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

const baseShape = {
  date: z.string().regex(DATE_RE, "date must be yyyy-MM-dd"),
  startTime: z.string().regex(TIME_RE, "startTime must be HH:mm"),
  endTime: z.string().regex(TIME_RE, "endTime must be HH:mm"),
  description: z.string().trim().min(1, "description required"),
  projectTag: z
    .string()
    .trim()
    .max(64)
    .nullish()
    .transform((v) => (v ? v : null)),
} as const;

export const otEntryInput = z.object(baseShape).refine(
  (d) => minutesBetween(d.startTime, d.endTime) !== null,
  { message: "endTime must be after startTime (same day)", path: ["endTime"] },
);
export type OtEntryInput = z.infer<typeof otEntryInput>;

export const otEntryPatch = z
  .object(baseShape)
  .partial()
  .refine(
    (d) => {
      if (d.startTime && d.endTime) {
        return minutesBetween(d.startTime, d.endTime) !== null;
      }
      return true;
    },
    { message: "endTime must be after startTime", path: ["endTime"] },
  );

export const monthParam = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM");
