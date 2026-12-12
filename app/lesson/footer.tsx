import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CheckCircle, XCircle } from "lucide-react";
import { useKey, useMedia } from "react-use";
import { m } from "framer-motion";

type Props = {
    onCheck: () => void;
    status: "correct"| "wrong" | "none" | "completed";
    disabled?: boolean;
    lessonId?: number;
};

export const Footer = ({
    onCheck,
    status,
    disabled,
    lessonId,
}: Props) => {
    useKey("Enter", onCheck, {}, [onCheck]);
    const isMobile = useMedia("(max-width: 1024px)");

    return (
        <m.footer
            key={status}
            initial={{ y: 32, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className={cn(
                "h-[100px] border-t-2 lg:h-[140px]",
                status === "correct" && "border-transparent bg-success/15",
                status === "wrong" && "border-transparent bg-danger/15",

            )}
        >
            <div className="mx-auto flex h-full max-w-[1140px] items-center justify-between px-6 lg:px-10">
                {status === "correct" && (
                    <div className="flex items-center text-base font-bold text-success lg:text-2xl">
                        <CheckCircle className="mr-4 h-6 w-6 lg:h-10 lg:w-10" />
                            Nicely done!
                    </div>
                )}

                {status === "wrong" && (
                    <div className="flex items-center text-base font-bold text-danger lg:text-2xl">
                        <XCircle className="mr-4 h-6 w-6 lg:h-10 lg:w-10" />
                        Try again.
                    </div>
                )}

                {status === "completed" && (
                    <Button
                        variant="default"
                        size={isMobile ? "sm" : "lg"}
                        onClick= {() => (window.location.href = `/lesson/${lessonId}`)}
                    >
                            Practice again
                    </Button>
                )}


                <Button
                    disabled={disabled}
                    aria-disabled={disabled}
                    className="ml-auto"
                    onClick={onCheck}
                    size={isMobile ? "sm" : "lg"}
                    variant={status === "wrong" ? "danger" : "secondary"}
                >
                    {status === "none" && "Check"}
                    {status === "correct" && "Next"}
                    {status === "wrong" && "Retry"}
                    {status === "completed" && "Continue"}
                </Button>

            </div>

        </m.footer>
    )
}