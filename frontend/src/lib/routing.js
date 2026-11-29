import App from "@/App";
import { connectionLoader, getConnectionProfileData } from "@/loaders/connectionLoader";
import { profileLoader } from "@/loaders/profileLoader";
import { requestLoader } from "@/loaders/requestsLoader";
import { authMiddleware } from "@/middlewares/authMiddleware";
import { Auth } from "@/pages/auth/Auth";
import { Connections } from "@/pages/connections/Connections";
import { Error } from "@/pages/Error";
import { Feed } from "@/pages/Feed";
import { Home } from "@/pages/home/Home";
import { Profile } from "@/pages/profile/Profile";
import { Requests } from "@/pages/requests/Requests";
import { AccountSettings } from "@/pages/settings/AccountSettings";
import { createBrowserRouter } from "react-router";
import { verifyEmailLoader } from "@/loaders/verifyEmailLoader";
import { VerifyEmail } from "@/pages/auth/VerifyEmail";
import { ResendVerification } from "@/pages/auth/ResendVerification";
import { ForgotPassword } from "@/pages/auth/ForgotPassword";
import { Pricing } from "@/pages/pricing/Pricing";
import { homeLoader, pricingLoader, settingsLoader } from "@/loaders/paymentLoaders";


export const routes = [
  {
    path: "/",
    Component: App,
    middleware: [authMiddleware],
    ErrorBoundary: Error,
    children: [
      {
        index: true,
        Component: Home,
        loader: homeLoader,
        handle: {
          access: "public"
        }
      },
      {
        path: '/signin',
        Component: Auth,
        handle: {
          access: "guest"
        }
      },
      {
        path: '/signup',
        Component: Auth,
        handle: {
          access: "guest"
        }
      },
      {
        // opened from the link in the verification email
        path: '/verify-email',
        Component: VerifyEmail,
        loader: verifyEmailLoader,
        handle: {
          access: "guest"
        }
      },
      {
        path: '/resend-verification',
        Component: ResendVerification,
        handle: {
          access: "guest"
        }
      },
      {
        path: '/forgot-password',
        Component: ForgotPassword,
        handle: {
          access: "guest"
        }
      },
      {
        path: '/feed',
        Component: Feed,
        handle: {
          access: "protected"
        }
      },
      {
        path: '/requests/:status',
        Component: Requests,
        loader: requestLoader,
        handle: {
          access: "protected",
        }
      },
      {
        path: '/connections',
        Component: Connections,
        loader: connectionLoader,
        handle: {
          access: "protected"
        }
      },
      {
        path: '/connections/profile/:userId',
        Component: Profile,
        loader: getConnectionProfileData,
        handle: {
          access: "protected",
          resource: 'connection-profile'
        }
      },
      {
        path: '/connections/:connectionId',
        Component: Connections,
        handle: {
          access: "protected",
          resource: 'connection'
        }
      },
      {
        path: '/profile',
        Component: Profile,
        loader: profileLoader,
        handle: {
          access: "protected"
        }
      },
      {
        // never paid - also linked from the "buy premium" warning emails
        path: '/pricing',
        Component: Pricing,
        loader: pricingLoader,
        handle: {
          access: "protected"
        }
      },
      {
        // plan expired - linked from the "renew" warning emails, same page as pricing
        path: '/renew',
        Component: Pricing,
        loader: pricingLoader,
        handle: {
          access: "protected"
        }
      },
      {
        path: '/settings',
        Component: AccountSettings,
        loader: settingsLoader,
        handle: {
          access: "protected"
        }
      },
    ],
  },
];


export const router = createBrowserRouter(routes)
