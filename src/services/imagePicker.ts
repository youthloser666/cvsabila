import { isCloudinaryConfigured, uploadAssetOrFallback } from "./cloudinary";

export interface ImagePickerOptions {
  maxDimension?: number;
  quality?: number;
  cloudinaryFolder?: string;
}

export async function compressImageDataUrl(
  dataUrl: string,
  options: ImagePickerOptions = {}
): Promise<string> {
  const { maxDimension = 400, quality = 0.8 } = options;

  // Keep SVG vector images untouched
  if (dataUrl.startsWith("data:image/svg+xml")) {
    return dataUrl;
  }

  if (typeof Image === "undefined" || typeof document === "undefined") {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width === 0 || height === 0) {
        resolve(dataUrl);
        return;
      }

      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Prefer WebP for high compression with alpha transparency support; fallback to JPEG
      const webpUrl = canvas.toDataURL("image/webp", quality);
      if (webpUrl.startsWith("data:image/webp")) {
        resolve(webpUrl.length < dataUrl.length ? webpUrl : dataUrl);
        return;
      }

      const jpegUrl = canvas.toDataURL("image/jpeg", quality);
      resolve(jpegUrl.length < dataUrl.length ? jpegUrl : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function pickImageAsBase64(
  options: ImagePickerOptions = {}
): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png, image/jpeg, image/jpg, image/webp, image/svg+xml";

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = async (e) => {
        const raw = (e.target?.result as string) || null;
        if (!raw) {
          resolve(null);
          return;
        }
        const compressed = await compressImageDataUrl(raw, options);
        if (options.cloudinaryFolder && isCloudinaryConfigured()) {
          const uploadedUrl = await uploadAssetOrFallback(
            compressed,
            options.cloudinaryFolder,
            compressed
          );
          resolve(uploadedUrl);
          return;
        }
        resolve(compressed);
      };
      reader.onerror = () => {
        resolve(null);
      };
      reader.readAsDataURL(file);
    };

    input.click();
  });
}
