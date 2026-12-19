import { BadRequestException, Controller, Module, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { diskStorage } from 'multer';

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? 'uploads';
const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.heic'];

/** path ของรูปที่อัปโหลดผ่านระบบ เช่น /uploads/<uuid>.jpg */
export const UPLOADED_IMAGE_PATH = /^\/uploads\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic)$/;

/** ตั้งค่าการรับไฟล์รูป: ชื่อไฟล์สุ่ม, ไม่เกิน 8MB, เฉพาะไฟล์รูป (ใช้ทั้งหลังร้านและหน้าร้าน) */
export const imageUploadOptions = {
  storage: diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req: unknown, file: Express.Multer.File, cb: (error: Error | null, accept: boolean) => void) => {
    const ok = file.mimetype.startsWith('image/') && ALLOWED.includes(extname(file.originalname).toLowerCase());
    cb(ok ? null : new BadRequestException('อัปโหลดได้เฉพาะไฟล์รูป jpg / png / webp / heic'), ok);
  },
};

/** อัปโหลดรูป (สลิปโอนเงิน / รูปชุด) -> คืน url สำหรับเก็บใน payment.slipUrl หรือ dress.imageUrl */
@Controller('uploads')
export class UploadsController {
  @Post()
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์');
    return { url: `/uploads/${file.filename}` };
  }
}

@Module({ controllers: [UploadsController] })
export class UploadsModule {}
