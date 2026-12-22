import { redirect } from "next/navigation";
import { getSellerSession } from "@/lib/supabase/serverSession";
import { getFooterSettings } from "@/lib/footerServer";
import SellerShell from "@/components/seller/SellerShell";

export default async function Layout({ children }) {
  const [{ user, isSeller }, footerSettings] = await Promise.all([getSellerSession(), getFooterSettings()]);

  // Las rutas API siguen validando sesión/rol como segunda capa; aquí solo se protege la UI.
  if (!user || isSeller !== true) {
    redirect("/sign-in");
  }

  return <SellerShell footerSettings={footerSettings}>{children}</SellerShell>;
}
