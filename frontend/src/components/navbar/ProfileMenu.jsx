import { LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NavLink } from "react-router";
import { useSelector } from "react-redux";
import { PremiumStatus } from "../PremiumStatus";

export const ProfileMenu = ({ handleSignout }) => {
  const { user } = useSelector(state => state.user)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full cursor-pointer"
          >
            <Avatar size="lg">
              <AvatarImage src={user?.profilePic.url} alt={user?.name} />
              <AvatarFallback>{user?.name[0].toUpperCase()}</AvatarFallback>
            </Avatar>
          </Button>
        }
      />
      <DropdownMenuContent
        className="card border border-white/10 text-foreground py-4 px-3 w-fit flex flex-col gap-y-2"
        alignOffset={-6}
      >
        <PremiumStatus className="mb-1" />

        <NavLink to='/profile'>
          {({ isActive }) => {
            return <DropdownMenuItem className={`${isActive && "active-bar"} text-md capitalize tracking-wide cursor-pointer dropdown-item px-3`}>
              <UserIcon className="size-5" />
              Profile
            </DropdownMenuItem>
          }}

        </NavLink>

        <NavLink to="/settings">
          {({ isActive }) => {
            return <DropdownMenuItem className={`${isActive && "active-bar"} text-md capitalize tracking-wide cursor-pointer dropdown-item px-3`}>
              <SettingsIcon className="size-5" />
              Settings
            </DropdownMenuItem>
          }}
        </NavLink>

        <DropdownMenuItem onClick={handleSignout} className="text-md capitalize tracking-wide cursor-pointer dropdown-item px-3">
          <LogOutIcon className="size-5" />
          sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
