import { cn } from "@/lib/utils";
import { ClerkLoaded, ClerkLoading, UserButton } from "@clerk/nextjs";
import { Loader } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SidebarItem } from "./sidebar-item";
import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { resolveLocale } from "@/lib/i18n";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

type Props = {
    className?: string;

};


export const Sidebar = async ({ className } : Props) => {
    const locale = resolveLocale(cookies().get("NEXT_LOCALE")?.value, null);
    const t = await getTranslations({ locale, namespace: "nav" });
    return (
        
            <div className={cn("flex  h-full md:w-[76px] lg:w-[256px] lg:fixed left-0 top-0 px-4 border-r-2 flex-col", className)}>
                <Link href="/learn">
                <div className="pt-8 pl-4 pb-7 flex items-center gap-x-3">
                                    <Image src="/mascot.svg" height={40} width={40} alt="Mascot" />
                                    <h1 className="text-2xl font-extrabold text-green-600 tracking-wide">
                                        Lingo
                                    </h1>
        </div>
        </Link>
        <div className="flex flex-col gap-y-2 flex-1">
        <SidebarItem 
            label={t("learn")} 
            href="/learn"
            iconSrc="/learn.svg"
            />

        <SidebarItem 
            label={t("leaderboard")} 
            href="/leaderboard"
            iconSrc="/leaderboard.svg"
            
            />
            
        <SidebarItem 
            label={t("quests")} 
            href="/quests"
            iconSrc="/quests.svg"
            />

        

        <SidebarItem label={t("shop")} href="/shop" iconSrc="/shop.svg" />
        <SidebarItem label={t("billing")} href="/billing" iconSrc="/points.svg" />
        <SidebarItem label={t("friends")} href="/friends" iconSrc="/learn.svg" />
        <SidebarItem label={t("account")} href="/account" iconSrc="/mascot.svg" />
        <div className="flex items-center gap-2 pt-2"><LocaleSwitcher current={locale} /><ThemeToggle /></div>

        </div>

        <div className="p-4">
            <ClerkLoading>
                <Loader className="h-5 w-5 text-muted-foreground animate-spin" />
            </ClerkLoading>

            <ClerkLoaded>
                <UserButton afterSignOutUrl="/" />
            </ClerkLoaded>
        </div>

    </div>

        
        
    );
};
