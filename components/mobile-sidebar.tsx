import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu } from "lucide-react"
import { Sidebar } from "./sidebar"

export const MobileSidebar = () => {   
    return (
        <Sheet>
            <SheetTrigger aria-label="Open navigation menu">
                <Menu className="text-white" aria-hidden />
            </SheetTrigger>
            <SheetContent className="p-0 z-[100]" side="right">
                <Sidebar />
            </SheetContent>
        </Sheet>
    )
    }