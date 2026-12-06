import { describe, expect, it } from "bun:test";
import {
  extractDisplayUsername,
  isSupabaseConfigured,
  resolveUsernameToEmail,
} from "../src/services/supabaseClient";
import {
  isBase64ImageDataUrl,
  isCloudinaryConfigured,
  isRemoteImageUrl,
  uploadAssetOrFallback,
} from "../src/services/cloudinary";

describe("Cloud Sync, Auth Helpers & Cloudinary Media Utilities", () => {
  it("should resolve usernames cleanly to email format for Supabase Auth", () => {
    expect(resolveUsernameToEmail("admin")).toBe("admin@cvsabila.internal");
    expect(resolveUsernameToEmail("  Sabila_Admin  ")).toBe(
      "sabila_admin@cvsabila.internal"
    );
    expect(resolveUsernameToEmail("owner", "custom.co.id")).toBe(
      "owner@custom.co.id"
    );
    expect(resolveUsernameToEmail("user@company.com")).toBe("user@company.com");
    expect(extractDisplayUsername("admin@cvsabila.internal")).toBe("admin");
  });

  it("should distinguish HTTPS cloud image URLs from base64 data URLs", () => {
    expect(
      isRemoteImageUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg")
    ).toBe(true);
    expect(isRemoteImageUrl("data:image/png;base64,abc")).toBe(false);

    expect(isBase64ImageDataUrl("data:image/png;base64,abc")).toBe(true);
    expect(
      isBase64ImageDataUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg")
    ).toBe(false);
  });

  it("should safely report unconfigured cloud services and fall back cleanly", async () => {
    expect(typeof isSupabaseConfigured()).toBe("boolean");
    expect(typeof isCloudinaryConfigured()).toBe("boolean");

    const remoteUrl = "https://res.cloudinary.com/demo/image/upload/test.png";
    expect(await uploadAssetOrFallback(remoteUrl, "products")).toBe(remoteUrl);

    const localData = "data:image/png;base64,AAA";
    expect(await uploadAssetOrFallback(localData, "products", localData)).toBe(
      localData
    );
  });
});
