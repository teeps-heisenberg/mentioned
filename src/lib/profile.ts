import { z } from "zod";

/** What we believe a business is. Stored as JSON and shown to the reader to check. */
export const profileSchema = z.object({
  name: z.string().min(1).max(80),
  /** Reads after "you are", such as "a booking tool". */
  what: z.string().min(1).max(160),
  /** Reads after "for", such as "small hotels". */
  who: z.string().min(1).max(160),
  category: z.string().min(1).max(80),
  /** A town or region, only when the business serves people there. */
  location: z.string().min(1).max(80).nullable(),
});

export type Profile = z.infer<typeof profileSchema>;
