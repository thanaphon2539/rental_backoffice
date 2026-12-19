export declare const UPLOAD_DIR: string;
export declare const UPLOADED_IMAGE_PATH: RegExp;
export declare const imageUploadOptions: {
    storage: import("multer").StorageEngine;
    limits: {
        fileSize: number;
    };
    fileFilter: (_req: unknown, file: Express.Multer.File, cb: (error: Error | null, accept: boolean) => void) => void;
};
export declare class UploadsController {
    upload(file?: Express.Multer.File): {
        url: string;
    };
}
export declare class UploadsModule {
}
