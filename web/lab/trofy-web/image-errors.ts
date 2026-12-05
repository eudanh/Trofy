import { recordDiagnostic } from "./diagnostics";

export function imageLoaded({ currentTarget }: { currentTarget: HTMLImageElement }) {
  currentTarget.style.visibility = "";
}

export function imageError({ currentTarget: image }: { currentTarget: HTMLImageElement }) {
  const source = image.getAttribute("src") ?? "";
  const asset = /^(\/api\/(?:cover|preview|trophy)\/[a-z0-9-]+)(?:\?image_retry=([12]))?$/i.exec(source);
  const attempt = Number(asset?.[2] ?? 0) + 1;
  recordDiagnostic("IMAGE_ERROR", "image", { attempt });
  if (!asset || attempt > 2) {
    image.style.visibility = "hidden";
    return;
  }

  // A different URL forces a fresh request after a temporary upstream failure.
  window.setTimeout(() => {
    if (image.isConnected && image.getAttribute("src") === source) {
      image.src = `${asset[1]}?image_retry=${attempt}`;
    }
  }, attempt === 1 ? 250 : 750);
}
