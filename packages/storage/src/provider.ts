/**
 * Storage provider abstraction.
 * Supports Supabase Storage and S3-compatible backends.
 */

export interface StorageProvider {
  upload(
    bucket: string,
    path: string,
    data: Buffer | ReadableStream,
    contentType: string
  ): Promise<{ url: string }>;

  getPublicUrl(bucket: string, path: string): string;

  delete(bucket: string, path: string): Promise<void>;

  list(bucket: string, prefix: string): Promise<string[]>;
}

export function getStorageProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER || "supabase";

  if (provider === "s3") {
    return createS3Provider();
  }

  return createSupabaseProvider();
}

// ─── Supabase Storage ────────────────────────────────────────────────

function createSupabaseProvider(): StorageProvider {
  const getClient = async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
    return createClient(url, key);
  };

  return {
    async upload(bucket, path, data, contentType) {
      const client = await getClient();
      const buffer = data instanceof Buffer ? data : Buffer.from(await streamToBuffer(data));

      const { error } = await client.storage
        .from(bucket)
        .upload(path, buffer, { contentType, upsert: true });

      if (error) throw new Error(`Upload failed: ${error.message}`);

      const { data: urlData } = client.storage.from(bucket).getPublicUrl(path);
      return { url: urlData.publicUrl };
    },

    getPublicUrl(bucket, path) {
      const url = process.env.SUPABASE_URL;
      return `${url}/storage/v1/object/public/${bucket}/${path}`;
    },

    async delete(bucket, path) {
      const client = await getClient();
      const { error } = await client.storage.from(bucket).remove([path]);
      if (error) throw new Error(`Delete failed: ${error.message}`);
    },

    async list(bucket, prefix) {
      const client = await getClient();
      const { data, error } = await client.storage.from(bucket).list(prefix);
      if (error) throw new Error(`List failed: ${error.message}`);
      return (data || []).map((f) => `${prefix}/${f.name}`);
    },
  };
}

// ─── S3 Compatible ───────────────────────────────────────────────────

function createS3Provider(): StorageProvider {
  const getS3 = async () => {
    const { S3Client } = await import("@aws-sdk/client-s3");
    return new S3Client({
      region: process.env.S3_REGION || "us-east-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_ENDPOINT,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || "",
        secretAccessKey: process.env.S3_SECRET_KEY || "",
      },
    });
  };

  return {
    async upload(bucket, path, data, contentType) {
      const { Upload } = await import("@aws-sdk/lib-storage");
      const s3 = await getS3();

      const upload = new Upload({
        client: s3,
        params: {
          Bucket: bucket,
          Key: path,
          Body: data,
          ContentType: contentType,
        },
      });

      await upload.done();

      const endpoint = process.env.S3_ENDPOINT || `https://${bucket}.s3.amazonaws.com`;
      return { url: `${endpoint}/${path}` };
    },

    getPublicUrl(bucket, path) {
      const endpoint = process.env.S3_ENDPOINT || `https://${bucket}.s3.amazonaws.com`;
      return `${endpoint}/${path}`;
    },

    async delete(bucket, path) {
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      const s3 = await getS3();
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: path }));
    },

    async list(bucket, prefix) {
      const { ListObjectsV2Command } = await import("@aws-sdk/client-s3");
      const s3 = await getS3();
      const res = await s3.send(
        new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix })
      );
      return (res.Contents || []).map((obj) => obj.Key!);
    },
  };
}

// ─── Util ────────────────────────────────────────────────────────────

async function streamToBuffer(stream: ReadableStream): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
