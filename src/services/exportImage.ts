import { domToJpeg, domToPng } from "modern-screenshot";
import { encodeSvgToBase64DataUrl } from "../assets/svk-logo";

export interface ExportImageOptions {
  format: "png" | "jpeg";
  elementId?: string;
  dpiMultiplier?: number;
}

/**
 * Converts legacy unencoded `data:image/svg+xml;utf8,...` URLs (including older
 * cached profiles in IndexedDB) into standard Base64 SVG data URLs so WebKit/Safari
 * decodes them reliably inside foreignObject exports.
 */
export function normalizeSvgDataUrl(src: string): string {
  if (!src || !src.startsWith("data:image/svg+xml") || src.includes(";base64,")) {
    return src;
  }
  const commaIdx = src.indexOf(",");
  if (commaIdx === -1) return src;
  let svgText = src.slice(commaIdx + 1);
  try {
    if (svgText.includes("%")) {
      svgText = decodeURIComponent(svgText);
    }
  } catch {
    // Keep raw payload if partial encoding
  }
  return encodeSvgToBase64DataUrl(svgText);
}

async function waitForSingleImage(img: HTMLImageElement): Promise<void> {
  if (!img.complete) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 3000);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }
  if (typeof img.decode === "function") {
    try {
      await img.decode();
    } catch {
      // Continue even if browser rejects decode on empty/broken image
    }
  }
}

async function rasterizeImageToPng(
  normalizedSrc: string,
  hintWidth: number,
  hintHeight: number
): Promise<string> {
  return new Promise((resolve) => {
    const loader = new Image();
    loader.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(normalizedSrc), 3000);

    loader.onload = () => {
      clearTimeout(timer);
      const targetW = Math.max(loader.naturalWidth || hintWidth || 400, 1);
      const targetH = Math.max(loader.naturalHeight || hintHeight || 120, 1);
      // Upscale SVGs 2x for crisp 300 DPI print clarity
      const scale = normalizedSrc.startsWith("data:image/svg+xml") ? 2 : 1;

      const canvas = document.createElement("canvas");
      canvas.width = targetW * scale;
      canvas.height = targetH * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(normalizedSrc);
        return;
      }
      ctx.drawImage(loader, 0, 0, canvas.width, canvas.height);
      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(normalizedSrc);
      }
    };

    loader.onerror = () => {
      clearTimeout(timer);
      resolve(normalizedSrc);
    };

    loader.src = normalizedSrc;
  });
}

async function buildSafariSafeImageMap(
  root: HTMLElement
): Promise<Map<string, string>> {
  const imgs = Array.from(root.querySelectorAll("img"));
  const rasterMap = new Map<string, string>();

  await Promise.all(imgs.map((img) => waitForSingleImage(img)));

  await Promise.all(
    imgs.map(async (img) => {
      const origSrc = img.getAttribute("src") || img.src;
      if (!origSrc || rasterMap.has(origSrc)) return;

      const normalized = normalizeSvgDataUrl(origSrc);
      // Rasterize SVG, WebP, or external/cached images to plain PNG so Safari
      // <foreignObject> never drops nested SVG/WebP images on first paint.
      if (
        normalized.startsWith("data:image/svg+xml") ||
        normalized.startsWith("data:image/webp") ||
        !normalized.startsWith("data:image/png")
      ) {
        const pngDataUrl = await rasterizeImageToPng(
          normalized,
          img.naturalWidth || img.width || 400,
          img.naturalHeight || img.height || 120
        );
        rasterMap.set(origSrc, pngDataUrl);
      } else {
        rasterMap.set(origSrc, normalized);
      }
    })
  );

  return rasterMap;
}

export async function generateHighResImage({
  format = "png",
  elementId = "a4-document-container",
  dpiMultiplier = 3.125, // 300 DPI / 96 DPI CSS baseline
}: ExportImageOptions): Promise<string> {
  const node = document.getElementById(elementId);
  if (!node) {
    throw new Error(`Target document node #${elementId} not found`);
  }

  const rasterMap = await buildSafariSafeImageMap(node);

  // Measure unscaled layout size (ignores CSS zoom transform on #a4-page-*)
  const width = node.offsetWidth || undefined;
  const height = node.offsetHeight || undefined;

  const options = {
    width,
    height,
    quality: 0.98,
    scale: dpiMultiplier,
    backgroundColor: "#ffffff",
    maximumCanvasSize: 4096,
    drawImageInterval: 150,
    filter: (child: Node) => {
      if (child instanceof HTMLElement) {
        return !child.classList?.contains("no-export");
      }
      return true;
    },
    style: {
      transform: "none",
      margin: "0",
    },
    onCloneEachNode: (cloned: Node) => {
      if (cloned instanceof HTMLImageElement) {
        const rawSrc = cloned.getAttribute("src") || cloned.src;
        const mapped = rasterMap.get(rawSrc) || normalizeSvgDataUrl(rawSrc);
        if (mapped && mapped !== rawSrc) {
          cloned.setAttribute("src", mapped);
        }
      }
    },
  };

  if (format === "jpeg") {
    return await domToJpeg(node, options);
  }
  return await domToPng(node, options);
}
