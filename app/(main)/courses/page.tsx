import { getCourses, getUserProgress } from "@/db/queries";
import { List } from "./list";
import { getTranslations } from "next-intl/server";

const CoursePage = async () => {
  const t = await getTranslations("courses");

  const coursesData = getCourses();
  const userProgressData = getUserProgress();

  const [courses, userProgress] = await Promise.all([coursesData, userProgressData]);

  return (
    <div className="h-full max-w-[912px] px-3 mx-auto">
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      <List
        courses={courses}
        activeCourseId={userProgress?.activeCourseId}
        labels={{
          popular: t("popular"),
          european: t("european"),
          asian: t("asian"),
          indian: t("indian"),
          beta: t("beta"),
        }}
      />
    </div>
  );
};

export default CoursePage;
