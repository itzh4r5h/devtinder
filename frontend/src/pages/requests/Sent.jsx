import { RequestsCard } from "./RequestsCard"
import { useDispatch } from "react-redux"
import { cancelSentReq } from "@/store/thunks/requestsThunk"
import { sentRequestRemoved } from "@/store/slices/requestsSlice"

export const Sent = ({ users }) => {
  // straight from the store, so a request they accept meanwhile disappears from here
  const cards = users
  const dispatch = useDispatch()
  const cancelReq = (connectionId) => {
    dispatch(cancelSentReq(connectionId))
    dispatch(sentRequestRemoved(connectionId))
  }

  if (cards.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <h2 className="text-muted-foreground text-2xl sm:text-3xl leading-9 sm:leading-10 text-center">
          You haven't sent any request right now!
        </h2>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-center sm:items-start sm:gap-5 lg:gap-6 mt-8 sm:mt-10 w-full">
      {cards.map(({ user, connectionId }) => (
        <div key={user._id} className="w-full sm:max-w-60 md:max-w-50 lg:max-w-70">
          <RequestsCard
            user={user}
            cancelReq={() => cancelReq(connectionId)}
            sentReq={true}
          />
        </div>
      ))}
    </div>
  )
}
