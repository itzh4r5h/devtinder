import { UpdateEmail } from "./UpdateEmail";
import { UpdatePassword } from "./UpdatePassword";
import { DeleteAccount } from "./DeleteAccount";
import { Billing } from "./Billing";
import { Settings } from "lucide-react";

export const AccountSettings = () => {
  return (
    <section className="flex-1 py-5 w-full flex flex-col items-center justify-center gap-5">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-wider text-center flex items-center gap-2">
        <Settings className="size-6 sm:size-7"/>
        <span>Account Settings</span>
      </h1>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 w-full">
        <UpdateEmail />

        <UpdatePassword />

        <DeleteAccount />

        <Billing />
      </div>
    </section>
  );
};
