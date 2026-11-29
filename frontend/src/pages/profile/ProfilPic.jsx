import { buttonVariants, Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SquarePen } from "lucide-react";
import { Controller } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEffect, useMemo, useState } from "react";
import { profilePicValidator } from "@/joi-validators/profilePicValidator";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { Check, X } from "lucide-react";
import { updateProfilePic } from "@/store/thunks/userThunk";
import { Spinner } from "@/components/ui/spinner";

export const ProfilPic = ({ user, uploaded, uploading, isConnectionProfileRoute }) => {
  const schema = useMemo(() => {
    return profilePicValidator()
  }, [])

  const { handleSubmit, control, watch, formState: { errors } } = useForm({ resolver: joiResolver(schema), reValidateMode: 'onSubmit' })
  const dispatch = useDispatch()
  useValidationErrorToast(errors)

  const selectedPic = watch('pic')
  const [previewUrl, setPreviewUrl] = useState(null)

  useEffect(() => {
    if (!selectedPic) {
      return
    }

    const picUrl = URL.createObjectURL(selectedPic)
    setPreviewUrl(picUrl)


    return () => {
      URL.revokeObjectURL(picUrl)
    }

  }, [selectedPic, user?.profilePic.url])

  useEffect(() => {
    if (uploaded) {
      setPreviewUrl(null)
    }
  }, [uploaded])

  const cancel = () => {
    setPreviewUrl(null)
  }
  const upload = handleSubmit((data) =>
    // upload failed: drop the preview so the current picture shows again
    dispatch(updateProfilePic(data)).then((action) => {
      if (updateProfilePic.rejected.match(action)) setPreviewUrl(null)
    })
  )
  const canEdit = !isConnectionProfileRoute

  // the controls are siblings of the avatar, not children: the avatar's after: border
  // overlay sits on top of its children and swallowed taps on mobile
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <Avatar className="size-60 sm:size-72 md:size-48 lg:size-64 xl:size-80">
          <AvatarImage src={previewUrl || user?.profilePic.url} alt={user?.name} />
          <AvatarFallback className="text-7xl sm:text-9xl md:text-7xl lg:text-9xl font-bold">{user?.name[0].toUpperCase()}</AvatarFallback>
        </Avatar>

        {/* on the rim of the circle (bottom right at 45deg is ~15% in from the box corner) */}
        {canEdit && !previewUrl && !uploading && (
          <span className="absolute bottom-[6%] right-[6%] z-10 rounded-full ring-4 ring-background">
            <ChooseFile control={control} />
          </span>
        )}
      </div>

      {canEdit && previewUrl && (
        uploading ? (
          <span className="flex h-11 items-center gap-2 text-foreground">
            <Spinner className="size-5" /> uploading...
          </span>
        ) : (
          <div className="flex items-center gap-3 text-foreground">
            <Button
              onClick={cancel}
              variant="outline"
              className="h-11 cursor-pointer rounded-full border-white/20 bg-white/5 px-5 hover:bg-white/10"
            >
              <X className="size-5" /> cancel
            </Button>
            <Button
              onClick={upload}
              variant="outline"
              className="button-bg h-11 cursor-pointer rounded-full px-5 font-bold"
            >
              <Check className="size-5" /> save
            </Button>
          </div>
        )
      )}
    </div>
  )
}

const ChooseFile = ({ control }) => {
  return (
    <>
      <label htmlFor="profilePic"
        className={cn(buttonVariants({ variant: 'outline', size: 'default', className: "button-bg cursor-pointer rounded-full size-10" }))}
      >
        <SquarePen className="size-5 text-foreground" />
      </label>
      <Controller
        name="pic"
        control={control}
        render={({ field }) => (
          <input
            id="profilePic"
            className="hidden"
            type="file"
            accept="image/png, image/jpeg, image/webp"
            // reset so picking the same file again (after a cancel or failed upload) fires onChange
            onClick={(e) => { e.target.value = null }}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              field.onChange(file); // ← single File, not FileList
            }}
          />
        )}
      />
    </>
  );
};
