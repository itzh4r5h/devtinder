import { useSelector } from "react-redux";
import { ConnecitonCard } from "./ConnectionCard";
import { Await, useLoaderData, useNavigate, useParams } from "react-router";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ConnectionsSkeleton } from "@/skeletons/ConnectionsSkeleton";
import { Chat } from "./chat/Chat";
import { ChatPlaceholder } from "./chat/ChatPlaceholder";
import { DisconnectDialog } from "./DisconnectDialog";
import { LoadError } from "@/components/LoadError";

const lastMessageTime = (conversation) =>
  conversation?.lastMessage ? new Date(conversation.lastMessage.createdAt).getTime() : 0

export const Connections = () => {
  const { connectionsData, isConnectionsReceived } = useSelector(state => state.connections)
  const { conversations } = useSelector(state => state.chat)
  const { connectionPromise } = useLoaderData() || {}
  const { connectionId } = useParams()

  const activeConnection = connectionsData.find((conn) => conn.connectionId === connectionId)
  const navigate = useNavigate()
  // the connection being disconnected. kept after the card is gone so the dialog can close
  // (and clean up after itself) normally
  const [disconnectTarget, setDisconnectTarget] = useState(null)
  const [disconnectOpen, setDisconnectOpen] = useState(false)
  const openDisconnect = (connection) => {
    setDisconnectTarget(connection)
    setDisconnectOpen(true)
  }

  // the open chat's connection is gone (disconnected by either side): back to the list
  const isStaleChat = Boolean(connectionId && isConnectionsReceived && !activeConnection)
  useEffect(() => {
    if (isStaleChat) navigate("/connections", { replace: true })
  }, [isStaleChat, navigate])

  // latest conversation first, connections without messages keep their order at the bottom
  const sortedConnections = useMemo(
    () =>
      connectionsData
        .map((conn, index) => ({ conn, index, time: lastMessageTime(conversations[conn.user._id]) }))
        .sort((a, b) => b.time - a.time || a.index - b.index)
        .map(({ conn }) => conn),
    [connectionsData, conversations]
  )

  return (
    <>
    <Suspense fallback={<ConnectionsSkeleton chatOpen={Boolean(connectionId)} />}>
      <Await resolve={connectionPromise} errorElement={<LoadError what="your connections" />}>
        {() => {
          return connectionsData.length > 0 ?
            <section className="flex-1 min-h-0 w-full grid grid-cols-1 md:grid-cols-[4fr_8fr] md:gap-3 py-3">
              {/* mobile shows either the list or the open chat, desktop shows both */}
              <div className={`${activeConnection ? "hidden md:flex" : "flex"} flex-col gap-3 rounded-xl overflow-y-scroll no-scrollbar min-h-0`}>
                {sortedConnections.map((conn) => {
                  return <ConnecitonCard connection={conn} key={conn.connectionId} onDisconnect={openDisconnect} />;
                })}
              </div>

              <div className={`${activeConnection ? "flex" : "hidden md:flex"} min-h-0 card border border-white/10 rounded-xl overflow-hidden`}>
                {activeConnection ?
                  <Chat key={activeConnection.user._id} connection={activeConnection} />
                  :
                  <ChatPlaceholder />
                }
              </div>
            </section>
            :
            <section className="flex-1 w-full flex justify-center items-center">
              <h2 className="text-muted-foreground text-2xl sm:text-3xl leading-9 sm:leading-10 text-center">
                You haven't made any connections right now!
              </h2>

            </section>
        }}
      </Await>
    </Suspense>

    {/* outside Suspense too: the redirect after disconnecting an open chat reloads the list */}
    {disconnectTarget && (
      <DisconnectDialog connection={disconnectTarget} open={disconnectOpen} onOpenChange={setDisconnectOpen} />
    )}
    </>
  );
};
