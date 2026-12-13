"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = resolvedTheme === "dark";
  // Render a neutral placeholder until mounted: resolvedTheme is unknown on
  // the server, so picking Sun/Moon during SSR caused hydration mismatches
  // (React #418) whenever the stored theme differed from the server default.
  if (!mounted)
    return (
      <Button variant="ghost" size="icon" disabled aria-hidden tabIndex={-1}>
        <Moon aria-hidden />
      </Button>
    );
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  );
}
