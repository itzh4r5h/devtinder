// total unread chat messages across all conversations (navbar badge)
export const selectTotalUnread = (state) =>
  Object.values(state.chat.conversations).reduce((sum, conv) => sum + (conv.unread || 0), 0)

// anything waiting for the user: shown as a dot on the mobile menu button
export const selectHasNotifications = (state) =>
  state.requests.pendingCount > 0 || selectTotalUnread(state) > 0
