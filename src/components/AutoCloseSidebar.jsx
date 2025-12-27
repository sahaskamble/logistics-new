'use client';

import { useSidebar } from "@/components/ui/sidebar";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export default function AutoCloseSidebar() {
  const { setOpenMobile } = useSidebar();
  const pathname = usePathname();

  // Close sidebar on route change
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return null;
}

