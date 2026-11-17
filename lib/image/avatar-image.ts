/**
 * Chuẩn bị ảnh đại diện trên trình duyệt: cắt vuông ở giữa, thu về 256x256, nén WebP (trình duyệt không hỗ trợ
 * thì JPEG). Ảnh gửi lên máy chủ vì vậy nhỏ (thường 10–40 KB) và không còn thông tin EXIF như vị trí chụp.
 */

const SIZE = 256;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

export class AvatarImageError extends Error {}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      // imageOrientation: ảnh chụp điện thoại xoay đúng chiều
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // rơi xuống cách dùng <img> bên dưới
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/"))
    throw new AvatarImageError("Hãy chọn một tệp ảnh.");
  if (file.size > MAX_INPUT_BYTES)
    throw new AvatarImageError("Ảnh lớn quá 15 MB, hãy chọn ảnh khác.");

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch {
    throw new AvatarImageError(
      "Trình duyệt không đọc được ảnh này. Hãy dùng ảnh JPG hoặc PNG.",
    );
  }
  const width = "naturalWidth" in source ? source.naturalWidth : source.width;
  const height =
    "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!width || !height) throw new AvatarImageError("Ảnh không có nội dung.");

  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new AvatarImageError("Trình duyệt không xử lý được ảnh.");
  context.imageSmoothingQuality = "high";
  // Nền trắng cho ảnh PNG trong suốt khi phải lưu JPEG
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(
    source,
    (width - side) / 2,
    (height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  if ("close" in source) source.close();

  const webp = await toBlob(canvas, "image/webp", 0.86);
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob(canvas, "image/jpeg", 0.88);
  if (jpeg) return jpeg;
  throw new AvatarImageError("Trình duyệt không nén được ảnh.");
}
