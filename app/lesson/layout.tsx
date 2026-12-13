import { PropsWithChildren } from "react";

const LessonLayout = ({ children }: PropsWithChildren) => {
  // min-h-dvh (not h-full): the % height chain through root-layout
  // providers/template wrappers is broken (auto heights), which collapsed
  // the quiz column and left the Check footer floating mid-page.
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex w-full flex-1 flex-col">{children}</div>
    </div>
  );
};

export default LessonLayout;
