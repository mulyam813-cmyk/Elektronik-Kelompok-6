import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth";

const ALLOWED_BUCKETS = new Set(["produk", "avatars"]);

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawBucket = String(formData.get("bucket") || "produk");
    const bucket = ALLOWED_BUCKETS.has(rawBucket) ? rawBucket : "produk";

    if (bucket === "produk" && auth.user.role !== "admin") {
      return NextResponse.json(
        { error: "Hanya Admin yang dapat mengunggah gambar produk." },
        { status: 403 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Format file harus berupa gambar (JPG, PNG, WEBP, SVG)." },
        { status: 400 }
      );
    }

    if (file.size > 3 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 3 MB." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Upload ke Supabase Storage gagal (${uploadError.message}). Pastikan bucket "${bucket}" sudah dibuat via supabase_setup.sql.`,
        },
        { status: 500 }
      );
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return NextResponse.json({ url: data.publicUrl });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Terjadi kesalahan saat upload.",
      },
      { status: 500 }
    );
  }
}
