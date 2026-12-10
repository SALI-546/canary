import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader /><main className="wrap" id="main">{children}</main><Footer /></>;
}
