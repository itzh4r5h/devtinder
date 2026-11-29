import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TAG_COLORS, TAG_LABELS } from "@/constants/tag";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { EditProfile } from "./EditProfile";
import { ProfileCompletionProgress } from "./ProfileCompletionProgress";
import { formatDate } from "@/lib/utils";
import { useSelector } from "react-redux";
import { ProfilPic } from "./ProfilPic";
import { Await, useLoaderData, useLocation } from "react-router";
import { Suspense } from "react";
import { ProfileSkeleton } from "@/skeletons/ProfileSkeleton";
import { LoadError } from "@/components/LoadError";

export const Profile = () => {
  const location = useLocation()
  const activeRoute = location.pathname
  const { user: userProfileData, uploading, uploaded } = useSelector(state => state.user)
  const isConnectionProfileRoute = activeRoute.includes('/connections/profile')
  const { connectionProfileData, userPromise } = useLoaderData()
  const user = isConnectionProfileRoute ? connectionProfileData : userProfileData

  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Await resolve={userPromise} errorElement={<LoadError what="your profile" />}>
        {() => {
          return <section className="flex-1 flex flex-col items-center justify-center gap-5 py-5 w-full">

            {!isConnectionProfileRoute && <ProfileCompletionProgress completionRate={user?.profileCompletionCount} />}

            <div className="grid grid-cols-1 md:grid-cols-[4fr_8fr] gap-5 w-full flex-1">
              <Card className="card border border-white/10 rounded-3xl p-4 py-6 w-full min-w-0">
                <CardContent className="flex flex-col gap-5 p-0 justify-center items-center h-full">
                  <h1 className="capitalize text-foreground text-2xl sm:text-3xl tracking-wide line-clamp-1 text-ellipsis max-w-full">
                    {user?.name}
                  </h1>
                  <ProfilPic uploading={uploading} uploaded={uploaded} user={user} isConnectionProfileRoute={isConnectionProfileRoute} />

                </CardContent>
              </Card>
              <Card className="card border border-white/10 rounded-3xl p-4 sm:p-6 w-full min-w-0 relative">
                {!isConnectionProfileRoute && <div className="absolute right-4 top-4 z-10">
                  <EditProfile />
                </div>
                }
                <CardContent className="flex justify-center flex-col h-full gap-6 p-0">
                  <div className="flex flex-col gap-5 justify-center md:px-5">
                    {/* pr leaves room for the edit button in the corner */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4 pr-12">
                      <Info title="role" desc={user?.role || "---"} />
                      <Info title="experience" desc={user?.experience || "---"} />
                      <Info title="connections" desc={user?.connections} />
                    </div>

                    <div className="flex-1 space-y-1">
                      <h4 className="text-muted-foreground capitalize text-base">
                        description
                      </h4>
                      <p className="text-foreground text-lg sm:text-xl lowercase tracking-wide break-words">
                        {user?.description || "------"}
                      </p>
                    </div>

                    <div className="flex-1 space-y-1">
                      <h4 className="text-muted-foreground capitalize text-base">
                        tags
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        {user?.tags.length > 0 ? user?.tags.map((tag, index) => {
                          return (
                            <Badge
                              key={tag.toLowerCase() + index}
                              className={`text-foreground ${TAG_COLORS[tag.toLowerCase()] ?? "bg-neutral-500 text-foreground"} leading-4 sm:text-sm h-7 px-3`}
                            >
                              {TAG_LABELS[tag.toLowerCase()] ?? tag}
                            </Badge>
                          );
                        }) :
                          <p className="text-foreground text-xl capitalize tracking-wide">
                            ----
                          </p>
                        }
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
                      <Info title="age" desc={user?.age || "---"} />
                      <Info title="gender" desc={user?.gender || "---"} />
                      <span className="col-span-2 sm:col-span-1">
                        <Info title="joined on" desc={formatDate(user?.createdAt)} />
                      </span>
                    </div>

                    {/* Socials */}
                    <div className="flex-1 space-y-2">
                      <h4 className="text-muted-foreground capitalize text-base">
                        socials
                      </h4>
                      {user?.socials ?
                        <div className="flex items-center gap-4 sm:gap-6 text-foreground">
                          <a href={`https://github.com/${user?.socials.github}`} target="_blank" rel="noopener noreferrer">
                            <Button
                              variant="outline"
                              className="button-bg cursor-pointer rounded-full size-10"
                            >
                              <FaGithub className="size-5" />
                            </Button>
                          </a>

                          <a href={`https://linkedin.com/in/${user?.socials.linkedin}`} target="_blank" rel="noopener noreferrer">
                            <Button
                              variant="outline"
                              className="button-bg cursor-pointer rounded-full size-10"
                            >
                              <FaLinkedin className="size-5" />
                            </Button>
                          </a>

                          <a href={`https://x.com/${user?.socials.x}`} target="_blank" rel="noopener noreferrer">
                            <Button
                              variant="outline"
                              className="button-bg cursor-pointer rounded-full size-10"
                            >
                              <FaXTwitter className="size-5" />
                            </Button>
                          </a>
                        </div>
                        : <p className="text-foreground text-2xl">---</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        }}</Await></Suspense>
  );
};

const Info = ({ title, desc }) => {
  return (
    <div className="min-w-0 space-y-1">
      <h4 className="text-muted-foreground capitalize text-sm sm:text-base">{title}</h4>
      <p className="text-foreground text-lg sm:text-2xl capitalize break-words">
        {desc}
      </p>
    </div>
  );
};
