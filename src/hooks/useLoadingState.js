'use client';

import { useEffect, useState } from "react";

export function useLoadingState(timeout = 3000) {
  const [isLoading, setIsLoading] = useState(false);

  const startLoading = () => {
    setIsLoading(true);
  }

  useEffect(() => {
    let timer;

    if (isLoading) {
      timer = window.setTimeout(() => {
        setIsLoading(false);
      }, timeout)
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    }
  }, [isLoading, timeout]);

  return { isLoading, startLoading };
}
