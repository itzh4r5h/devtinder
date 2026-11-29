import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Heart, MessageSquare, Trash, TriangleAlert, UserRound, Users } from "lucide-react";

const DELETED_ITEMS = [
  { Icon: UserRound, label: "Your profile, photo and details" },
  { Icon: Users, label: "All your connections" },
  { Icon: Heart, label: "Sent and received requests" },
  { Icon: MessageSquare, label: "Your entire chat history" },
]

export const DeleteAccount = () => {
  return (
    <Card className="card border border-red-500/50 text-foreground rounded-3xl p-4 sm:p-5 flex-1 md:col-span-2 lg:col-span-1">
      <CardHeader>
        <h1 className="text-2xl text-center tracking-wider font-semibold capitalize text-red-500">
          Delete Account
        </h1>
      </CardHeader>
      <CardContent className="p-0 flex flex-1 flex-col gap-4 text-muted-foreground">
        <p className="text-base">
          Leaving DevTinder? Deleting your account permanently removes:
        </p>
        <ul className="flex flex-col gap-2.5 text-foreground">
          {DELETED_ITEMS.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-3">
              <Icon className="size-4 shrink-0 text-red-500" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          This can't be undone, and deleted data can't be recovered later.
        </p>

        <Separator className="mt-auto" />

        <Button
          variant="destructive"
          size="lg"
          className="font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground"
        >
          <Trash className="size-5" /> delete account
        </Button>
      </CardContent>
    </Card>
  );
};
