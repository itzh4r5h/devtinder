import Joi from 'joi'

export const profilePicValidator = () => {
  const schema = Joi.object({
    pic: Joi.object().instance(File).custom((file, helpers) => {
      const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

      if (!allowedTypes.includes(file.type)) {
        return helpers.error("file.type");
      }

      if (file.size > 2 * 1024 * 1024) {
        return helpers.error("file.size");
      }

      return file; // valid
    }).messages({
      // same messages as the backend (PATCH /users/pic)
      "file.type": "Only png and jpeg and webp images are allowed",
      "file.size": "image must be smaller than 2MB",
    }),

  }); return schema
} 
