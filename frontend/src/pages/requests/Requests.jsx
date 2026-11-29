import { Tabs } from "@/components/Tabs";
import { Inbox, Send } from "lucide-react";
import { Await, useLoaderData, useLocation } from "react-router";
import { Received } from "./Received";
import { Sent } from "./Sent";
import { useSelector } from "react-redux";
import { Suspense } from "react";
import { RequestsSkeleton } from "@/skeletons/RequestsSkeleton";
import { LoadError } from "@/components/LoadError";

export const Requests = () => {
  const location = useLocation();
  const activeRoute = location.pathname;
  const tabs = [
    {
      name: "received",
      Icon: Inbox,
      route: "/requests/received",
    },
    {
      name: "sent",
      Icon: Send,
      route: "/requests/sent",
    },
  ];
  const { requestsPromise } = useLoaderData()


  const { received, sent } = useSelector(state => state.requests)

  return (
    <section className="my-6 flex flex-1 flex-col">

      <div className="w-full sm:w-2/3 lg:w-1/2 mx-auto">
        <Tabs activeRoute={activeRoute} tabs={tabs} />
      </div>
      <Suspense fallback={<RequestsSkeleton sent={activeRoute === tabs[1].route} />}>
        <Await resolve={requestsPromise} errorElement={<LoadError what="your requests" />}>
          {() => {
            return <>
              {activeRoute === tabs[0].route && <Received users={received} />}
              {activeRoute === tabs[1].route && <Sent users={sent} />}
            </>
          }}
        </Await>
      </Suspense>
    </section>

  );
};
