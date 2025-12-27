import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { redirect } from "next/navigation";

export default async function IndexPage() {
  const user = await getCurrentUser();

  if (!user) {
    return redirect("/login");
  }

  return redirect('/customer/dashboard');
}
