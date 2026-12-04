export interface CompressedImageResult {
  file: File;
  previewUrl: string;
  originalSizeKb: number;
  compressedSizeKb: number;
}

interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  fileName?: string;
}

const ALLOWED_INPUT_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

/**
 * Compresses and resizes an image directly in the browser using Canvas API
 * before uploading to Supabase Storage (`avatars` bucket).
 */
export async function compressAvatarImage(
  file: File,
  options: CompressOptions = {}
): Promise<CompressedImageResult> {
  return compressImageInternal(file, {
    maxDimension: options.maxDimension ?? 720,
    quality: options.quality ?? 0.82,
    fileName: options.fileName ?? "avatar",
    maxTargetBytes: 450 * 1024,
  });
}

/**
 * Compresses a job listing photo in the browser before uploading to `job-media`.
 */
export async function compressJobImage(
  file: File,
  options: CompressOptions = {}
): Promise<CompressedImageResult> {
  return compressImageInternal(file, {
    maxDimension: options.maxDimension ?? 1440,
    quality: options.quality ?? 0.84,
    fileName: options.fileName ?? "photo",
    maxTargetBytes: 900 * 1024,
  });
}

async function compressImageInternal(
  file: File,
  options: {
    maxDimension: number;
    quality: number;
    fileName: string;
    maxTargetBytes: number;
  }
): Promise<CompressedImageResult> {
  const { maxDimension, quality, fileName, maxTargetBytes } = options;

  if (!ALLOWED_INPUT_TYPES.has(file.type)) {
    throw new Error("Formato inválido. Envie uma imagem JPG, PNG ou WebP.");
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error("A imagem selecionada é muito grande (máximo 15 MB).");
  }

  const image = await loadImageFromFile(file);
  const { width, height } = calculateTargetSize(
    image.naturalWidth,
    image.naturalHeight,
    maxDimension
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível processar a imagem no navegador.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);

  // Prefer WebP; fall back to JPEG if browser cannot encode WebP
  let mimeType: "image/webp" | "image/jpeg" = "image/webp";
  let blob = await canvasToBlob(canvas, mimeType, quality);

  if (!blob || blob.type !== "image/webp") {
    mimeType = "image/jpeg";
    blob = await canvasToBlob(canvas, mimeType, quality);
  }

  if (!blob) {
    throw new Error("Falha ao comprimir a imagem.");
  }

  if (blob.size > maxTargetBytes) {
    const smaller = await canvasToBlob(canvas, mimeType, 0.68);
    if (smaller) blob = smaller;
  }

  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  const compressedFile = new File([blob], `${fileName}.${ext}`, {
    type: mimeType,
    lastModified: Date.now(),
  });

  const previewUrl = URL.createObjectURL(compressedFile);

  return {
    file: compressedFile,
    previewUrl,
    originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
    compressedSizeKb: Math.max(1, Math.round(compressedFile.size / 1024)),
  };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Não foi possível ler o arquivo de imagem."));
    };
    img.src = objectUrl;
  });
}

function calculateTargetSize(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number
) {
  if (naturalWidth <= maxDimension && naturalHeight <= maxDimension) {
    return { width: naturalWidth, height: naturalHeight };
  }

  const ratio = Math.min(
    maxDimension / naturalWidth,
    maxDimension / naturalHeight
  );
  return {
    width: Math.max(1, Math.round(naturalWidth * ratio)),
    height: Math.max(1, Math.round(naturalHeight * ratio)),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}
