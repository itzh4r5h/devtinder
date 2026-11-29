import { CustomError } from "../middlewares/error-middleware.js"
import { User } from "../models/user-model.js"
import { profileCompletion } from "../utils/profileCompletion.js"
import { profileUpdateValidator } from "../joi-validators/user-validators.js"
import { deleteFromImageKit, uploadToImageKit } from "../utils/uploadImage.js"
import { passwordValidator } from "../joi-validators/auth-validators.js"
import { assertPassword, deleteUserCascade } from "../services/account-service.js"
import { disconnectUser } from "../socket/index.js"



export const viewProfile = async (req, res) => {
  const user = await User.findById(req.user._id).select("+pendingEmail")
  const userData = user.toObject()
  // lets account settings resume an email change after a refresh (the otp itself is never sent)
  userData.emailChangeInProgress = Boolean(user.pendingEmail)
  userData.pendingEmail = user.pendingEmail ?? null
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
  if (!req.file) {
    throw new CustomError("please select an image to upload", 400);
  }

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

// the same cleanup the scheduled job runs, but asked for by the user from account settings.
// payment records are kept for accounting, an active premium plan is not refunded
export const deleteAccount = async (req, res) => {
  const { password } = req.body ?? {};

  const errorMessage = passwordValidator({ password });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const user = await assertPassword(req.user._id, password, res);

  await deleteUserCascade(user);

  disconnectUser(user._id);
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "prod",
    sameSite: "lax",
  });

  res.status(200).json({
    success: true,
    message: "account deleted successfully",
  });
}
