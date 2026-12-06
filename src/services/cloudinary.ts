export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  baseFolder: string;
}

function readEnv(key: string): string {
  try {
    if (typeof import.meta !== "undefined" && import.meta.env) {
      const val = import.meta.env[key];
      if (typeof val === "string") return val.trim();
    }
  } catch {
    // Fallback when import.meta.env is unavailable
  }
  return "";
}

export function getCloudinaryConfig(): CloudinaryConfig {
  return {
    cloudName: readEnv("VITE_CLOUDINARY_CLOUD_NAME"),
    uploadPreset: readEnv("VITE_CLOUDINARY_UPLOAD_PRESET"),
    baseFolder: readEnv("VITE_CLOUDINARY_FOLDER") || "cvsabila",
  };
}

export function isCloudinaryConfigured(): boolean {
  const cfg = getCloudinaryConfig();
  return (
    Boolean(cfg.cloudName) &&
    Boolean(cfg.uploadPreset) &&
    !cfg.cloudName.includes("YOUR_CLOUDINARY") &&
    !cfg.uploadPreset.includes("YOUR_UNSIGNED")
  );
}

export function isRemoteImageUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export function isBase64ImageDataUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.trim().startsWith("data:image/");
}

export async function uploadImageToCloudinary(
  source: File | string,
  subFolder = "products"
): Promise<string> {
  const { cloudName, uploadPreset, baseFolder } = getCloudinaryConfig();
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary belum dikonfigurasi pada environment variables.");
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const formData = new FormData();
  formData.append("file", source);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", `${baseFolder}/${subFolder}`);

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Upload Cloudinary gagal (${response.status}): ${text}`);
  }

  const payload = (await response.json()) as { secure_url?: string; url?: string };
  const secureUrl = payload.secure_url || payload.url;
  if (!secureUrl) {
    throw new Error("Respons Cloudinary tidak menyertakan secure_url.");
  }
  return secureUrl;
}

export async function uploadAssetOrFallback(
  dataUrlOrFile: File | string,
  subFolder = "products",
  fallbackDataUrl?: string
): Promise<string> {
  if (typeof dataUrlOrFile === "string" && isRemoteImageUrl(dataUrlOrFile)) {
    return dataUrlOrFile;
  }

  const fallback =
    fallbackDataUrl ?? (typeof dataUrlOrFile === "string" ? dataUrlOrFile : "");

  if (!isCloudinaryConfigured()) {
    return fallback;
  }

  try {
    return await uploadImageToCloudinary(dataUrlOrFile, subFolder);
  } catch (err) {
    console.warn("Cloudinary upload failed, using local fallback:", err);
    return fallback;
  }
}
