import { store } from "@/store/store";
import { redirect } from "react-router";
import { toast } from "react-toastify";
import { PREMIUM_FREE_PATHS, getPremiumPath, isPremium } from "@/lib/premium";

// pages an incomplete profile can still open: billing / account settings, and completing
// the profile itself (which needs premium first)
const PROFILE_FREE_PATHS = ["/profile", ...PREMIUM_FREE_PATHS]

export const authorization = (matchedRoute, isLoggedIn) => {
  const access = matchedRoute.route.handle.access
  const pathname = matchedRoute?.pathname
  const { user } = store.getState().user

  // same order as the backend: logged in -> premium -> profile complete
  if (isLoggedIn && !isPremium(user) && !PREMIUM_FREE_PATHS.includes(pathname)) {
    throw redirect(getPremiumPath(user))
  }
  if (isLoggedIn && !user?.isProfileCompleted && !PROFILE_FREE_PATHS.includes(pathname)) {
    toast.info("please complete your profile first")
    throw redirect('/profile')
  }
  if (access === 'public') return true
  if (access === 'guest') return !isLoggedIn
  if (access === 'protected') return isLoggedIn

  return false
};
