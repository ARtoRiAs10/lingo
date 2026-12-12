import { MobileHeader } from "@/components/mobile-header";
import { Sidebar } from "@/components/sidebar";
import { BottomNav } from "@/components/bottom-nav";
type props = { children : React.ReactNode };
const MainLayout = ({ children } : props) => (<>
  <MobileHeader />
  <Sidebar className="hidden md:flex" />
  <main className="h-full pb-20 pt-[50px] md:pl-[76px] md:pt-0 lg:pl-[256px] lg:pb-0">
    <div className="mx-auto h-full max-w-[1056px] pt-6">{children}</div>
  </main>
  <BottomNav />
</>);
export default MainLayout;
