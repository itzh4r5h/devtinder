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
const maxSize = 2 * 1024 * 1024
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: maxSize },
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

