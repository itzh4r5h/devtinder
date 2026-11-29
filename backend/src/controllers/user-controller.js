import { CustomError } from "../middlewares/error-middleware.js"
import { User } from "../models/user-model.js"
import { profileCompletion } from "../utils/profileCompletion.js"
import { profileUpdateValidator } from "../joi-validators/user-validators.js"
import { deleteFromImageKit, uploadToImageKit } from "../utils/uploadImage.js"



export const viewProfile = async (req, res) => {
  const user = await User.findById(req.user._id)
  const userData = user.toObject()
  const { profileCompletionCount } = profileCompletion(userData)
  userData.profileCompletionCount = profileCompletionCount
  res.status(200).json(userData)
}

export const updateProfile = async (req, res) => {

  const errorMessage = profileUpdateValidator(req.body)

  if (errorMessage) {
    throw new CustomError(errorMessage, 400)
  }

  const user = await User.findByIdAndUpdate(req.user._id, req.body, { runValidators: true, returnDocument: 'after' })
  const userData = user.toObject()
  const { profileCompletionCount } = profileCompletion(userData)
  userData.profileCompletionCount = profileCompletionCount
  if (profileCompletionCount === 100 && !user.isProfileCompleted) {
    user.isProfileCompleted = true
    userData.isProfileCompleted = true
    await user.save()
  }


  res.status(200).json({
    success: true,
    message: 'updated successfully',
    user: userData
  })
}

export const updateProfilePic = async (req, res) => {
  const { buffer, originalname } = req.file;

  // upload first, so a failed upload leaves the current picture untouched
  const { url, fileId } = await uploadToImageKit(buffer, originalname);

  // swap in the new picture and get the old one back in the same query
  const oldUser = await User.findByIdAndUpdate(
    req.user._id,
    { profilePic: { url, fileId } },
    { runValidators: true, new: false }
  );

  // the new picture is already saved, so a failed cleanup only leaves an orphan file
  try {
    await deleteFromImageKit(oldUser.profilePic?.fileId);
  } catch (error) {
    console.error(`could not delete old profile pic ${oldUser.profilePic?.fileId}:`, error.message);
  }

  const user = await User.findById(req.user._id);

  const userData = user.toObject()
  const { profileCompletionCount } = profileCompletion(userData)
  userData.profileCompletionCount = profileCompletionCount

  if (profileCompletionCount === 100 && !user.isProfileCompleted) {
    user.isProfileCompleted = true
    userData.isProfileCompleted = true
    await user.save()
  }

  res.status(200).json({
    success: true,
    message: "profile picture updated",
    user: userData,
  });
}
