import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import crypto from "crypto";

import { LOG_PREFIX, MAX_FILE_SIZE, ALLOWED_AUDIO_TYPES } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      console.log(`${LOG_PREFIX.UPLOAD} 未收到文件`);
      return NextResponse.json(
        { success: false, error: "请上传音频文件" },
        { status: 400 }
      );
    }

    console.log(`${LOG_PREFIX.UPLOAD} 收到文件: ${file.name} (${file.size} bytes)`);

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "文件大小超过限制 (最大 50MB)" },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_AUDIO_TYPES.includes(ext)) {
      return NextResponse.json(
        { success: false, error: `不支持的音频格式: ${ext}，仅支持 webm/wav/mp3` },
        { status: 400 }
      );
    }

    // Save file with unique ID
    const uploadsDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const fileId = crypto.randomUUID();
    const savedName = `${fileId}.${ext}`;
    const filePath = path.join(uploadsDir, savedName);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    console.log(`${LOG_PREFIX.UPLOAD} 文件已保存: ${filePath} (${file.size} bytes)`);

    return NextResponse.json({
      success: true,
      data: {
        fileId,
        fileName: file.name,
        fileSize: file.size,
        filePath: savedName,
      },
    });
  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} 上传失败:`, error);
    return NextResponse.json(
      { success: false, error: "文件上传失败" },
      { status: 500 }
    );
  }
}
