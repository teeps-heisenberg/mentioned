import { notFound } from "next/navigation";
import { shareWords } from "@/lib/share";
import { loadFreeView } from "@/server/load-report";
import { canDraw, SHARE_IMAGE_SIZE, shareImage } from "@/server/share-image";

export const alt = "The result of this report";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ publicId: string }> }) {
  const view = await loadFreeView((await params).publicId);
  if (!view) notFound();
  const words = shareWords({
    ...view,
    subject: canDraw(view.subject) ? view.subject : "this business",
  });
  return shareImage({ ...words, detail: canDraw(words.detail ?? "") ? words.detail : null });
}
