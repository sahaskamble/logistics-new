import AppSidebar from "@/components/app-sidebar";
import AutoCloseSidebar from "@/components/AutoCloseSidebar";
import CustomerHeader from "@/components/customer/Header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { UserProvider } from "@/contexts/UserContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { PresenceInitializer } from "@/components/presence/PresenceInitializer";
import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { redirect } from "next/navigation";

export default async function RootCustomerLayout({ children }) {
  // Fetch user on server side
  const user = await getCurrentUser();

  // Redirect to login if not authenticated
  if (!user) {
    redirect('/login');
  }

  return (
    <UserProvider initialUser={user}>
      <NotificationProvider>
        <ChatProvider>
          <PresenceInitializer />
          <SidebarProvider>
            <AutoCloseSidebar />
            <AppSidebar />
            <SidebarInset>
              <CustomerHeader />
              <main className="w-full p-2">
                {children}
              </main>
            </SidebarInset>
          </SidebarProvider>
        </ChatProvider>
      </NotificationProvider>
    </UserProvider>
  );
}

