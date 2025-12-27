'use client';

import { useLoadingState } from "@/hooks/useLoadingState";
import LoaderButton from "./custome_components/loaderButton";

export function HomePage() {
  const { isLoading, startLoading } = useLoadingState(1000);

  return (
    <LoaderButton isLoading={isLoading} onClick={() => { startLoading(); alert("Button Clicked It's Working!!!!") }}>
      Click me
    </LoaderButton>
  )
}
