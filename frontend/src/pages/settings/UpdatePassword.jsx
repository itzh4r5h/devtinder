import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Save } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const UpdatePassword = () => {
  return (
    <Card className="card border border-white/10 text-foreground rounded-3xl p-4 sm:p-5 flex-1">
      <CardHeader>
        <h1 className="text-2xl text-center tracking-wider font-semibold capitalize">
          Change Password
        </h1>
      </CardHeader>
      <CardContent className="p-0 flex flex-1 flex-col">
        <form className="flex flex-1 flex-col">
          <FieldGroup className="flex-1">
            <Field>
              <FieldLabel
                htmlFor="current_password"
                className="text-foreground text-base"
              >
                Current Password
              </FieldLabel>
              <PasswordInput id="current_password" />
            </Field>
            <Field>
              <FieldLabel
                htmlFor="new_password"
                className="text-foreground text-base"
              >
                New Password
              </FieldLabel>
              <PasswordInput id="new_password" />
            </Field>
            <Field>
              <FieldLabel
                htmlFor="confirm_new_password"
                className="text-foreground text-base"
              >
                Confirm New Password
              </FieldLabel>
              <PasswordInput id="confirm_new_password" />
            </Field>

            <Button
              variant="outline"
              size="lg"
              className="button-bg font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground mt-auto"
            >
              <Save className="size-5" /> Update
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
};
