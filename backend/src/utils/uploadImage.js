import multer from 'multer';
import { CustomError } from '../middlewares/error-middleware.js'
import ImageKit from "imagekit";

// initializing imagekit with credentials from env
export const imagekitInstance = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: "https://ik.imagekit.io/hczmohsn7"
});

// configuring multer for handling file uploads in memory
const MAX_SIZE_MB = 2
const maxSize = MAX_SIZE_MB * 1024 * 1024
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  // one file only, so extra files or fields can't be used to fill up memory
  limits: { fileSize: maxSize, files: 1 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new CustomError("Only png and jpeg and webp images are allowed", 400), false);
    }
    cb(null, true);
  },
});

// uploads are split per environment: devtinder/local in dev, devtinder/prod in production
// defaults to local so a missing env var never writes into the prod folder
export const getUploadsFolder = () => `devtinder/${process.env.UPLOADS_FOLDER || "local"}`;

// multer errors have no status code, so they used to reach the frontend as a 500
const MULTER_ERRORS = {
  LIMIT_FILE_SIZE: [`image must be smaller than ${MAX_SIZE_MB}MB`, 413],
  LIMIT_FILE_COUNT: ["only one image can be uploaded", 400],
  LIMIT_UNEXPECTED_FILE: ["unexpected file field, send the image as 'pic'", 400],
};

// upload.single with readable errors, use instead of upload.single(field) in routes
export const uploadSingleImage = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const [message, statusCode] = MULTER_ERRORS[err.code] ?? ["invalid upload", 400];
      return next(new CustomError(message, statusCode));
    }

    // e.g. the file type CustomError from fileFilter
    next(err);
  });
};

// function to upload image on imagekit.io
export const uploadToImageKit = async (fileBuffer, fileName, folder = getUploadsFolder()) => {
  try {
    const result = await imagekitInstance.upload({
      file: fileBuffer.toString("base64"), // convert buffer to base64
      fileName,
      folder,
    });

    return {
      url: result.url,
      fileId: result.fileId,
    };
  } catch (error) {
    throw new CustomError("Error while uploading...", 500);
  }
};

// deletes by fileId, which is unique across the whole account, so it works for any folder
export const deleteFromImageKit = async (fileId) => {
  if (!fileId || fileId === "none") return;
  await imagekitInstance.deleteFile(fileId);
};

