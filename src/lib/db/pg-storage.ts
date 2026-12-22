import { buildMediaUrl, deleteMediaObject, uploadMediaObject } from "@/lib/aws/s3";

export function createAwsStorageClient() {
  return {
    from(bucket: string) {
      const prefix = bucket.replace(/^\/+|\/+$/g, "");
      const fullKey = (path: string) => `${prefix}/${path.replace(/^\/+/, "")}`;

      return {
        async upload(
          path: string,
          file: File | Blob | Buffer | Uint8Array,
          options?: { contentType?: string; upsert?: boolean },
        ): Promise<{ data: { path: string } | null; error: { message: string } | null }> {
          try {
            let bytes: Buffer | Uint8Array;
            let contentType = options?.contentType || "application/octet-stream";
            if (file instanceof Uint8Array) {
              bytes = file;
            } else {
              bytes = Buffer.from(await file.arrayBuffer());
              if (!options?.contentType && file.type) contentType = file.type;
            }
            await uploadMediaObject(fullKey(path), bytes, contentType);
            return { data: { path }, error: null };
          } catch (err) {
            return {
              data: null,
              error: { message: err instanceof Error ? err.message : "S3 upload failed" },
            };
          }
        },

        async remove(paths: string[]): Promise<{ data: unknown; error: { message: string } | null }> {
          try {
            await Promise.all(paths.map((p) => deleteMediaObject(fullKey(p))));
            return { data: paths, error: null };
          } catch (err) {
            return {
              data: null,
              error: { message: err instanceof Error ? err.message : "S3 delete failed" },
            };
          }
        },

        getPublicUrl(path: string): { data: { publicUrl: string } } {
          return { data: { publicUrl: buildMediaUrl(fullKey(path)) } };
        },
      };
    },
  };
}
