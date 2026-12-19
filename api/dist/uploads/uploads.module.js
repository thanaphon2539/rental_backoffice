var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { BadRequestException, Controller, Module, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { diskStorage } from 'multer';
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? 'uploads';
const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.heic'];
export const UPLOADED_IMAGE_PATH = /^\/uploads\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic)$/;
export const imageUploadOptions = {
    storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ok = file.mimetype.startsWith('image/') && ALLOWED.includes(extname(file.originalname).toLowerCase());
        cb(ok ? null : new BadRequestException('อัปโหลดได้เฉพาะไฟล์รูป jpg / png / webp / heic'), ok);
    },
};
let UploadsController = class UploadsController {
    upload(file) {
        if (!file)
            throw new BadRequestException('ไม่พบไฟล์');
        return { url: `/uploads/${file.filename}` };
    }
};
__decorate([
    Post(),
    UseInterceptors(FileInterceptor('file', imageUploadOptions)),
    __param(0, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UploadsController.prototype, "upload", null);
UploadsController = __decorate([
    Controller('uploads')
], UploadsController);
export { UploadsController };
let UploadsModule = class UploadsModule {
};
UploadsModule = __decorate([
    Module({ controllers: [UploadsController] })
], UploadsModule);
export { UploadsModule };
//# sourceMappingURL=uploads.module.js.map