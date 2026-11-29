import express from 'express'
import { isAuthorized, isValidData } from '../middlewares/auth-middleware.js'
import { asyncHandler } from "../middlewares/async-handler.js"
import { cancelSentRequest, connectionFeed, disconnect, reviewRequest, viewNotifications, sendRequest, viewConnections, viewPendingReviewRequests, viewSentRequests } from '../controllers/connection-controller.js'
import { checkProfileCompletion } from '../middlewares/check-profile-completion.js'
import { requirePremium } from '../middlewares/require-premium.js'

export const connectionRouter = express.Router()

// for sending connection req
connectionRouter.post("/req", isAuthorized, requirePremium, checkProfileCompletion, isValidData, asyncHandler(sendRequest))
// for viewing sent requests
connectionRouter.get('/req', isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(viewSentRequests))
// for cancel sent req
connectionRouter.delete('/req/:connection_id', isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(cancelSentRequest))


// for accepting or rejecting req
connectionRouter.post("/review", isAuthorized, requirePremium, checkProfileCompletion, isValidData, asyncHandler(reviewRequest))
// for viewing recevied requests
connectionRouter.get("/review", isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(viewPendingReviewRequests))

// for viewing connections
connectionRouter.get("/view", isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(viewConnections))

// for the navbar badges: pending requests + unread messages (static path, so it goes before /:connection_id)
connectionRouter.get("/notifications", isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(viewNotifications))

// for disconnecting from a connection, also deletes the chat between them
connectionRouter.delete("/:connection_id", isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(disconnect))

// for getting all users who are not connected
connectionRouter.get('/feed', isAuthorized, requirePremium, checkProfileCompletion, asyncHandler(connectionFeed))
