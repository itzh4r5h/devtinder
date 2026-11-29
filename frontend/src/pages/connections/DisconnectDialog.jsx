import { useState } from "react";
import { useDispatch } from "react-redux";
import { Unplug } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { disconnectConnection } from "@/store/thunks/disconnectThunk";

// confirm + disconnect. the server also deletes the whole chat, for both users
export const DisconnectDialog = ({ connection, open, onOpenChange }) => {
  const dispatch = useDispatch()
  const [disconnecting, setDisconnecting] = useState(false)
  const { user, connectionId } = connection

  const handleDisconnect = async () => {
    setDisconnecting(true)
    const result = await dispatch(disconnectConnection({ connectionId, userId: user._id }))
    setDisconnecting(false)
    // on success the card (and this dialog) is removed from the list
    if (disconnectConnection.fulfilled.match(result)) onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !disconnecting && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/15 text-destructive">
            <Unplug />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg">
            Disconnect from <span className="capitalize">{user.name}</span>?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Your chat history with <span className="capitalize">{user.name}</span> will be deleted for both of you.
            This can't be undone, but you can connect again later.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={disconnecting}
            className="cursor-pointer border-white/10 bg-transparent hover:bg-white/5 dark:bg-transparent dark:hover:bg-white/5"
          >
            cancel
          </AlertDialogCancel>
          <Button
            onClick={handleDisconnect}
            disabled={disconnecting}
            className="cursor-pointer bg-red-600 font-bold text-foreground hover:bg-red-600/80"
          >
            {disconnecting && <Spinner />}
            {disconnecting ? "disconnecting..." : "disconnect"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
