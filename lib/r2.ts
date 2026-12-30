import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 4 * 1024 * 1024;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

function r2Client() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${requiredEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: requiredEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("R2_SECRET_ACCESS_KEY"),
    },
  });
}

function extensionFor(type: string) {
  if (type === "image/jpeg") {
    return "jpg";
  }
  return type.split("/")[1] ?? "bin";
}

export async function uploadEventImage(
  file: File,
): Promise<{ url: string } | { error: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    return { error: "Image must be a JPEG, PNG, WebP, or GIF." };
  }

  if (file.size > MAX_BYTES) {
    return { error: "Image must be 4 MB or smaller." };
  }

  const key = `events/${crypto.randomUUID()}.${extensionFor(file.type)}`;
  const body = Buffer.from(await file.arrayBuffer());

  await r2Client().send(
    new PutObjectCommand({
      Bucket: requiredEnv("R2_BUCKET_NAME"),
      Key: key,
      Body: body,
      ContentType: file.type,
    }),
  );

  const base = requiredEnv("R2_PUBLIC_BASE_URL").replace(/\/$/, "");
  return { url: `${base}/${key}` };
}
