'use client';

import Image from "next/image";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarRail
} from "./ui/sidebar";
import Footer from "./nav-footer";
import { customerNav } from "@/lib/constants/navbar";
import CollapsiableNav from "./nav-content";

export default function AppSidebar({ ...props }) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex justify-center items-center p-3">
          <Image
            src={'/logo.png'}
            width={200}
            height={100}
            alt="Logo"
          />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <CollapsiableNav items={customerNav} />
      </SidebarContent>
      <SidebarFooter>
        <Footer />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

