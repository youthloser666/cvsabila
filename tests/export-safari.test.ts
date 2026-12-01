import { describe, expect, it } from "bun:test";
import { encodeSvgToBase64DataUrl, SVK_DEFAULT_LOGO_SVG } from "../src/assets/svk-logo";
import { normalizeSvgDataUrl } from "../src/services/exportImage";

describe("Safari-Safe SVG Logo & Image Export Normalization", () => {
  it("should encode default SVK logo as standard Base64 SVG data URL", () => {
    expect(SVK_DEFAULT_LOGO_SVG.startsWith("data:image/svg+xml;base64,")).toBe(
      true
    );
    const b64 = SVK_DEFAULT_LOGO_SVG.split(",")[1];
    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    );
    expect(decoded).toContain("<svg");
    expect(decoded).toContain("SABILA MULTI KREASINDO");
    expect(decoded).toContain("#7a7a7a");
  });

  it("should convert legacy utf8 SVG data URLs to Base64 SVG data URLs", () => {
    const legacyUtf8 = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><text fill="%236e7173">SVK</text></svg>`;
    const normalized = normalizeSvgDataUrl(legacyUtf8);

    expect(normalized.startsWith("data:image/svg+xml;base64,")).toBe(true);
    const b64 = normalized.split(",")[1];
    const decoded = atob(b64);
    expect(decoded).toContain('fill="#6e7173"');
  });

  it("should leave existing PNG and JPEG data URLs untouched", () => {
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
    expect(normalizeSvgDataUrl(png)).toBe(png);

    const encoded = encodeSvgToBase64DataUrl("<svg></svg>");
    expect(normalizeSvgDataUrl(encoded)).toBe(encoded);
  });
});
