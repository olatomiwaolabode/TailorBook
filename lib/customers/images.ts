const imageTypes = {
  "image/jpeg": { extension: "jpg", signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/png": { extension: "png", signature: (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 },
  "image/webp": { extension: "webp", signature: (bytes: Uint8Array) => bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 },
} as const;

export async function inspectCustomerImage(file: File) {
  if (file.size < 1 || file.size > 5 * 1024 * 1024) {
    return { error: "Choose an image smaller than 5 MB.", image: null };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = Object.entries(imageTypes).find(([mimeType, type]) =>
    file.type === mimeType && type.signature(bytes),
  );
  if (!image) {
    return { error: "Use a valid JPEG, PNG or WebP image.", image: null };
  }
  return {
    error: null,
    image: {
      bytes,
      contentType: image[0],
      extension: image[1].extension,
    },
  };
}
