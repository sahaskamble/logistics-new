'use client';

import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "../ui/breadcrumb";
import { Separator } from "../ui/separator";
import { SidebarTrigger } from "../ui/sidebar";
import { NotificationBell } from "../notifications/NotificationBell";
import { Fragment } from "react";

export default function CustomerHeader() {

  const path = usePathname();
  const pathname = path?.split('/').filter(Boolean) || [];

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2 px-4 flex-1 justify-between">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 data-[orientation=vertical]:h-4"
          />
          <Breadcrumb>
          <BreadcrumbList>
            {
              pathname.map((path, index) => {
                const href = `/${pathname.slice(0, index + 1).join('/')}`;
                const isLast = index === pathname.length - 1;
                const decodedSegment = decodeURIComponent(path);

                return (
                  <Fragment key={href}>
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage>{decodedSegment}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink href={href}>
                          {decodedSegment}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {!isLast && <BreadcrumbSeparator />}
                  </Fragment>
                );
              })
            }
          </BreadcrumbList>
        </Breadcrumb>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
        </div>
      </div>
    </header >
  )
}

