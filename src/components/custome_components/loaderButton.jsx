'use client';

import { Button } from "../ui/button";
import { Loader2Icon } from "lucide-react";

export default function LoaderButton({
  children,
  isLoading = false,
  loadingText = "loading...",
  ...rest
}) {
  return (
    <Button
      {...rest}
      disabled={rest.disabled || isLoading}
    >
      {
        isLoading ? (
          <>
            <Loader2Icon className="animate-spin" />
            {loadingText}
          </>
        ) : (
          children
        )
      }
    </Button>
  )
}

