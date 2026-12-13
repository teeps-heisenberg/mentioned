import { SHARE_IMAGE_SIZE, shareImage } from "@/server/share-image";

export const alt = "Mentioned. When buyers ask ChatGPT, does it mention you?";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    lead: "When buyers ask ChatGPT, does it",
    marked: "mention you?",
    detail: "Type your website and read the answers.",
  });
}
