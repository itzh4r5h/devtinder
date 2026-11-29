import { RequestsCard } from "@/pages/requests/RequestsCard";
import {
  motion,
  useAnimationControls,
  useMotionValue,
  useTransform,
} from "motion/react";
import { AnimatePresence, LayoutGroup } from "motion/react";
import { useEffect, useState } from "react";
import { RequestsCardModal } from "./RequestsCardModal";
import { useDispatch } from "react-redux";
import { reviewRecievedReq } from "@/store/thunks/requestsThunk";
import { receivedRequestRemoved } from "@/store/slices/requestsSlice";

export const Received = ({ users }) => {
  // straight from the store, so requests arriving / cancelled live show up here
  const cards = users;
  const [selectedUser, setSelectedUser] = useState(null);
  const dispatch = useDispatch()
  useEffect(() => {
    document.body.style.overflow = selectedUser ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedUser]);

  const x = useMotionValue(0);
  const controls = useAnimationControls();
  const swipeDistance = Math.floor(Math.min(window.innerWidth * 0.19, 200));
  const opacity = useTransform(
    x,
    [-swipeDistance, -50, 0, 50, swipeDistance],
    [0, 1, 1, 1, 0],
  );
  const rotate = useTransform(x, [-swipeDistance, swipeDistance], [-20, 20]);

  const [isAnimating, setIsAnimating] = useState(false);

  const swipeCard = async (direction) => {
    // to prevent double clicks, clicked but then dragged back, double taps on mobile
    if (isAnimating) return;

    setIsAnimating(true);

    const currentX = x.get();
    const targetX =
      direction === "right"
        ? currentX + swipeDistance
        : currentX - swipeDistance;

    x.stop();

    await controls.start({
      x: targetX,
      transition: {
        duration: 0.25,
        ease: "easeOut",
      },
    });


    switch (direction) {
      case "right":
        dispatch(reviewRecievedReq({ status: 'accepted', id: selectedUser.connectionId }))
        break;

      case "left":
        dispatch(reviewRecievedReq({ status: 'rejected', id: selectedUser.connectionId }))
        break;
    }
    // right away, the request:reviewed socket event confirms it (counted once either way)
    dispatch(receivedRequestRemoved(selectedUser.connectionId));
    setIsAnimating(false);
    setSelectedUser(null);


  };

  return (
    <>
      {cards.length > 0 ? <LayoutGroup>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-center sm:items-start sm:gap-5 lg:gap-6 mt-8 sm:mt-10 w-full">
          {cards.map(({ user, connectionId }) => (
            <div
              onClick={() => setSelectedUser({ user, connectionId })}
              key={user._id}
              className="w-full sm:max-w-60 md:max-w-50 lg:max-w-70 cursor-pointer"
            >
              <RequestsCard
                user={user}
                isSelected={selectedUser?.user._id === user._id}
              />
            </div>
          ))
          }
        </div>

        <AnimatePresence>
          {selectedUser && (
            <>
              <motion.div
                className="fixed inset-0 z-100 bg-black/50 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.2,
                  delay: 0.05,
                }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedUser(null)}
              />

              <div className="fixed inset-0 z-150 flex items-center justify-center pointer-events-none">
                <motion.div
                  initial={{ opacity: 1, rotate: 0, x: 0 }}
                  animate={controls}
                  dragConstraints={{
                    left: 0,
                    right: 0,
                  }}
                  dragElastic={0.5}
                  style={{
                    x,
                    opacity,
                    rotate,
                  }}
                >
                  <RequestsCardModal
                    user={selectedUser.user}
                    onAccept={() => swipeCard("right")}
                    onReject={() => swipeCard("left")}
                  />
                </motion.div>
              </div>
            </>
          )}
        </AnimatePresence>
      </LayoutGroup> :
        <div className="flex-1 flex justify-center items-center">
          <h2 className="text-muted-foreground text-2xl sm:text-3xl leading-9 sm:leading-10 text-center">
            You haven't received any request right now!
          </h2>

        </div>
      }</>
  );
};
