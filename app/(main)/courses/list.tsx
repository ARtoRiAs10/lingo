"use client";
import { useState, useTransition } from "react";
import { m } from "framer-motion";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { upsertUserProgress } from "@/action/user-progress";
import { courses, userProgress } from "@/db/schema";
import { Card } from "./card";
type Course = typeof courses.$inferSelect;
type Props = {
  courses: Course[];
  activeCourseId?: typeof userProgress.$inferSelect.activeCourseId;
  labels?: { popular: string; european: string; asian: string; indian: string; beta: string };
};
const SECTION_ORDER = ["Popular", "European", "Asian", "Indian languages"] as const;
export const List = ({ courses: all, activeCourseId, labels }: Props) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const onClick = (id: number) => {
    if (pending) return;
    if (id === activeCourseId) return router.push("/learn");
    startTransition(() => {
      upsertUserProgress(id).catch(() => toast.error("Something went wrong"));
    });
  };
  const labelFor = (s: string) =>
    !labels
      ? s
      : s === "Popular"
        ? labels.popular
        : s === "European"
          ? labels.european
          : s === "Asian"
            ? labels.asian
            : labels.indian;
  const [query, setQuery] = useState("");
  const filteredAll = query
    ? all.filter((c) =>
        `${c.title} ${c.nativeName ?? ""}`.toLowerCase().includes(query.toLowerCase()),
      )
    : all;
  const sorted = [...filteredAll].sort(
    (a, b) => (a.popularityRank ?? 999) - (b.popularityRank ?? 999),
  );
  const popular = sorted.slice(0, 8);
  const sections: { title: string; items: Course[] }[] = SectionOrder()
    .map((title) => ({
      title,
      items: title === "Popular" ? popular : sorted.filter((c) => c.category === title),
    }))
    .filter((s) => s.items.length > 0);
  function SectionOrder() {
    return SECTION_ORDER;
  }
  return (
    <div className="space-y-8">
      <div className="pt-4">
        <label className="sr-only" htmlFor="course-search">
          Search courses
        </label>
        <Input
          id="course-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search languages…"
          aria-label="Search courses"
        />
      </div>
      {sections.map((section) => (
        <section key={section.title} aria-label={labelFor(section.title)}>
          <h2 className="pt-4 text-lg font-bold text-foreground">{labelFor(section.title)}</h2>
          <div className="pt-4 grid grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
            {section.items.map((course) => (
              <m.div
                key={course.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Card
                  id={course.id}
                  code={course.code}
                  title={course.title}
                  nativeName={course.nativeName}
                  direction={course.direction}
                  isBeta={course.reviewStatus === "draft"}
                  betaLabel={labels?.beta ?? "Beta"}
                  imageSrc={course.imageSrc}
                  onClick={onClick}
                  disabled={pending}
                  active={course.id === activeCourseId}
                />
              </m.div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
