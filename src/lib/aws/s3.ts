import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const REGION = process.env.AWS_REGION || process.env.PDR_AWS_REGION || "us-east-2";
const BUCKET = process.env.S3_MEDIA_BUCKET || "panderey-product-images-265628784864";

let client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!client) {
    const accessKeyId = process.env.PDR_S3_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.PDR_S3_SECRET_ACCESS_KEY?.trim();
    client = new S3Client({
      region: REGION,
      ...(accessKeyId && secretAccessKey
        ? { credentials: { accessKeyId, secretAccessKey } }
        : {}),
    });
  }
  return client;
}

export function getMediaBucket(): string {
  return BUCKET;
}

export async function uploadMediaObject(key: string, body: Buffer | Uint8Array, contentType: string) {
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

export async function deleteMediaObject(key: string) {
  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
}

export async function getMediaObject(key: string) {
  return getS3Client().send(
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
}

export function buildMediaUrl(key: string): string {
  if (!key) return "";
  if (key.startsWith("http://") || key.startsWith("https://") || key.startsWith("/")) {
    return key;
  }
  const cdnBase = process.env.NEXT_PUBLIC_S3_MEDIA_URL;
  if (cdnBase) {
    return `${cdnBase.replace(/\/$/, "")}/${key.replace(/^\//, "")}`;
  }
  return `/api/media/${key.replace(/^\//, "")}`;
}
