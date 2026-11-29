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
  return (
    <Avatar className="relative size-60 sm:size-72 md:size-48 lg:size-64 xl:size-80">
      <AvatarImage src={previewUrl || user?.profilePic.url} alt="LR" />
      <AvatarFallback className="text-7xl sm:text-9xl md:text-7xl lg:text-9xl font-bold">{user?.name[0].toUpperCase()}</AvatarFallback>
      {!isConnectionProfileRoute && <>
        {previewUrl && !uploading ? <div className="absolute right-0 bottom-0 flex gap-2 items-center text-foreground">
          <Button
            onClick={handleSubmit((data) =>
              // upload failed: drop the preview so the current picture shows again
              dispatch(updateProfilePic(data)).then((action) => {
                if (updateProfilePic.rejected.match(action)) setPreviewUrl(null)
              })
            )}
            variant="outline"
            className="button-bg cursor-pointer rounded-full size-10"
          >
            <Check className="size-5" />
          </Button>
          <Button
            onClick={cancel}
            variant="outline"
            className="button-bg cursor-pointer rounded-full size-10"
          >
            <X className="size-5" />
          </Button>
        </div> : !uploading ? <span className="absolute right-1 bottom-1 lg:right-3 lg:bottom-2"><ChooseFile control={control} /></span> : <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-sm text-foreground">uploading...</span>}
      </>}
    </Avatar>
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
