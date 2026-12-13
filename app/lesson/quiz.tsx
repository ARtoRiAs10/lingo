"use client";

import { useRef, useState, useTransition } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Mic, Volume2, Flame, Trophy } from "lucide-react";
import { FloatingReward } from "@/lib/motion/components";
import { dirX } from "@/lib/motion/variants";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button as UiButton } from "@/components/ui/button";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAudio, useMount } from "react-use";
import { toast } from "sonner";

import { upsertChallengeProgress } from "@/action/challenge-progress";
import { reduceHearts } from "@/action/user-progress";
import { MAX_HEARTS } from "@/constants";
import { challengeOptions, challenges } from "@/db/schema";
import { useHeartsModal } from "@/store/use-hearts-modal";
import { usePracticeModal } from "@/store/use-practice-modal";

import { Challenge } from "./challenge";
import { ReportMistake } from "@/components/report-mistake";
import { track } from "@/lib/analytics";
import { Footer } from "./footer";
import { Header } from "./header";
import { QuestionBubble } from "./question-bubble";
import { ResultCard } from "./result-card";

type QuizProps = {
  initialPercentage: number;
  initialHearts: number;
  initialLessonId: number;
  initialLessonChallenges: (typeof challenges.$inferSelect & {
    completed: boolean;
    challengeOptions: (typeof challengeOptions.$inferSelect)[];
  })[];
  userSubscription: { isActive: boolean } | null;
};

export const Quiz = ({
  initialPercentage,
  initialHearts,
  initialLessonId,
  initialLessonChallenges,
  userSubscription,
}: QuizProps) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [correctAudio, _c, correctControls] = useAudio({ src: "/correct.wav" });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [incorrectAudio, _i, incorrectControls] = useAudio({
    src: "/incorrect.wav",
  });
  const [finishAudio] = useAudio({
    src: "/finish.mp3",
    autoPlay: true,
  });
  const reduceMotion = useReducedMotion();
  const startedAt = useRef(Date.now());
  const [combo, setCombo] = useState(0);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const [xpFloat, setXpFloat] = useState(0);
  const [unlockedModal, setUnlockedModal] = useState<string[]>([]);
  const [streakModal, setStreakModal] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { open: openHeartsModal } = useHeartsModal();
  const { open: openPracticeModal } = usePracticeModal();

  useMount(() => {
    track("lesson_started", { lessonId: initialLessonId });
    if (initialPercentage === 100) openPracticeModal();
  });

  const [lessonId] = useState(initialLessonId);
  const [hearts, setHearts] = useState(initialHearts);
  const [percentage, setPercentage] = useState(() => {
    return initialPercentage === 100 ? 0 : initialPercentage;
  });
  const [challenges] = useState(initialLessonChallenges);

  const [activeIndex, setActiveIndex] = useState(() => {
    const uncompletedIndex = challenges.findIndex((challenge) => !challenge.completed);

    return uncompletedIndex === -1 ? 0 : uncompletedIndex;
  });

  const [selectedOption, setSelectedOption] = useState<number>();
  const [status, setStatus] = useState<"none" | "wrong" | "correct">("none");

  const challenge = challenges[activeIndex];
  const options = challenge?.challengeOptions ?? [];

  const onNext = () => {
    if (activeIndex + 1 >= challenges.length)
      track("lesson_completed", { lessonId, challenges: challenges.length });
    setActiveIndex((current) => current + 1);
  };
  const speakText = (text: string) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      /* speechSynthesis unsupported */
    }
  };
  const startSpeaking = () => {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult:
          | ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void)
          | null;
        start: () => void;
      };
    };
    const Ctor = w.webkitSpeechRecognition;
    if (!Ctor) {
      toast.message("Speech recognition is not available in this browser.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    const correct = options.find((o) => o.correct);
    rec.onresult = (e) => {
      const said = e.results[0][0].transcript.trim().toLowerCase();
      const target = (correct?.text ?? "").toLowerCase();
      if (correct && said && (target.includes(said) || said.includes(target)))
        setSelectedOption(correct.id);
      else toast.message("Try again — listen to the word and repeat it.");
    };
    rec.start();
  };

  const onSelect = (id: number) => {
    if (status !== "none") return;

    setSelectedOption(id);
  };

  const onContinue = () => {
    if (!selectedOption) return;

    if (status === "wrong") {
      setStatus("none");
      setSelectedOption(undefined);
      return;
    }

    if (status === "correct") {
      onNext();
      setStatus("none");
      setSelectedOption(undefined);
      return;
    }

    const correctOption = options.find((option) => option.correct);

    if (!correctOption) return;

    if (correctOption.id === selectedOption) {
      startTransition(() => {
        upsertChallengeProgress(challenge.id, selectedOption)
          .then((response) => {
            if (response?.error === "hearts") {
              openHeartsModal();
              return;
            }

            setCombo((c) => c + 1);
            setStats((s) => ({ ...s, correct: s.correct + 1 }));
            setXpFloat(Date.now());
            if (response?.unlocked?.length) setUnlockedModal(response.unlocked);
            if (response?.streakChanged) setStreakModal(response.streak ?? 1);
            void correctControls.play();
            setStatus("correct");
            setPercentage((prev) => prev + 100 / challenges.length);

            // This is a practice
            if (initialPercentage === 100) {
              setHearts((prev) => Math.min(prev + 1, MAX_HEARTS));
            }
          })
          .catch(() => toast.error("Something went wrong. Please try again."));
      });
    } else {
      startTransition(() => {
        reduceHearts(challenge.id)
          .then((response) => {
            if (response?.error === "hearts") {
              openHeartsModal();
              return;
            }

            void incorrectControls.play();
            setCombo(0);
            setStats((s) => ({ ...s, wrong: s.wrong + 1 }));
            setStatus("wrong");

            if (!response?.error) setHearts((prev) => Math.max(prev - 1, 0));
          })
          .catch(() => toast.error("Something went wrong. Please try again."));
      });
    }
  };

  if (!challenge) {
    return (
      <>
        {finishAudio}
        <ConfettiEffect enabled={!reduceMotion} />
        <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center gap-y-4 text-center lg:gap-y-8">
          <Image
            src="/finish.svg"
            alt="Finish"
            className="hidden lg:block"
            height={100}
            width={100}
          />

          <Image
            src="/finish.svg"
            alt="Finish"
            className="block lg:hidden"
            height={100}
            width={100}
          />

          <h1 className="text-lg font-bold text-foreground lg:text-3xl">
            Great job! <br /> You&apos;ve completed the lesson.
          </h1>

          <p className="text-sm text-muted-foreground" role="status">
            Accuracy{" "}
            {stats.correct + stats.wrong
              ? Math.round((stats.correct / (stats.correct + stats.wrong)) * 100)
              : 100}
            % · Time {Math.max(1, Math.round((Date.now() - startedAt.current) / 1000))}s
          </p>
          <div className="flex w-full items-center gap-x-4">
            <ResultCard variant="points" value={challenges.length * 10} />
            <ResultCard variant="hearts" value={userSubscription?.isActive ? Infinity : hearts} />
          </div>
        </div>

        <Footer lessonId={lessonId} status="completed" onCheck={() => router.push("/learn")} />
      </>
    );
  }

  const title = challenge.type === "ASSIST" ? "Select the correct meaning" : challenge.question;

  return (
    <>
      {incorrectAudio}
      {correctAudio}
      <Header
        hearts={hearts}
        percentage={percentage}
        hasActiveSubscription={!!userSubscription?.isActive}
        combo={combo}
      />

      <div className="flex-1">
        <div className="flex h-full items-center justify-center">
          <div className="flex w-full flex-col gap-y-12 px-6 lg:min-h-[350px] lg:w-[600px] lg:px-0">
            <h1 className="script-content text-center text-lg font-bold text-foreground lg:text-start lg:text-3xl">
              {title}
            </h1>

            <div className="relative">
              {xpFloat > 0 && <FloatingReward text="+10 XP" rewardKey={String(xpFloat)} />}
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={`${challenge.id}-${activeIndex}`}
                  initial={{ opacity: 0, x: dirX(32) }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dirX(-32) }}
                  transition={{ duration: 0.25 }}
                >
                  {challenge.type === "ASSIST" && <QuestionBubble question={challenge.question} />}
                  {challenge.type === "LISTEN" && (
                    <div className="mb-4">
                      <button
                        type="button"
                        className="rounded-xl border-2 bg-card px-4 py-2 font-bold text-foreground shadow-1 hover:bg-accent"
                        onClick={() => {
                          const c = options.find((o) => o.correct);
                          if (c) speakText(c.text);
                        }}
                        aria-label="Play the word you need to pick"
                      >
                        <Volume2 className="mr-2 inline h-5 w-5" aria-hidden />
                        Listen
                      </button>
                      {speaking && (
                        <span className="ml-3 inline-flex items-end gap-1" aria-hidden>
                          {[0, 1, 2, 3].map((i) => (
                            <span
                              key={i}
                              className="w-1.5 animate-pulse rounded bg-brand"
                              style={{ height: 8 + i * 5, animationDelay: `${i * 120}ms` }}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                  )}
                  {challenge.type === "SPEAK" && (
                    <div className="mb-4">
                      <button
                        type="button"
                        className="rounded-xl border-2 bg-card px-4 py-2 font-bold text-foreground shadow-1 hover:bg-accent"
                        onClick={startSpeaking}
                        aria-label="Speak the answer"
                      >
                        <Mic className="mr-2 inline h-5 w-5" aria-hidden />
                        Speak (Web Speech API)
                      </button>
                    </div>
                  )}
                  {challenge.type === "TYPE" && (
                    <form
                      className="mb-4 flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const input = new FormData(e.currentTarget).get("typed");
                        const c = options.find((o) => o.correct);
                        const norm = (s: unknown) =>
                          String(s ?? "")
                            .trim()
                            .toLowerCase();
                        if (
                          c &&
                          (norm(input) === norm(c.text) || norm(input) === norm(c.romanization))
                        )
                          setSelectedOption(c.id);
                        else if (options[0]) setSelectedOption(options[0].id);
                      }}
                    >
                      <label className="sr-only" htmlFor="type-answer">
                        Type the answer
                      </label>
                      <input
                        id="type-answer"
                        name="typed"
                        aria-label="Type the answer"
                        className="w-full rounded-xl border-2 bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        placeholder="Type the word"
                      />
                      <button
                        type="submit"
                        className="rounded-xl border-2 border-border bg-card px-3 font-bold text-foreground shadow-1 hover:bg-accent"
                      >
                        Set answer
                      </button>
                    </form>
                  )}
                  <Challenge
                    options={options}
                    onSelect={onSelect}
                    status={status}
                    selectedOption={selectedOption}
                    disabled={pending}
                    type={challenge.type}
                  />
                  {status !== "none" && challenge.explanation && (
                    <p
                      role="status"
                      className="mt-4 rounded-xl border-2 border-xp/30 bg-xp/10 p-3 text-sm text-foreground"
                    >
                      {challenge.explanation}
                    </p>
                  )}
                  <div className="mt-3">
                    <ReportMistake challengeId={challenge.id} />
                  </div>
                </m.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <Footer disabled={pending || !selectedOption} status={status} onCheck={onContinue} />
      <Dialog
        open={streakModal > 0}
        onOpenChange={(o) => {
          if (!o) setStreakModal(0);
        }}
      >
        <DialogContent className="text-center">
          <DialogHeader>
            <DialogTitle>Streak day {streakModal}!</DialogTitle>
            <DialogDescription>Keep the flame alive — come back tomorrow.</DialogDescription>
          </DialogHeader>
          <m.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="mx-auto"
          >
            <Flame className="h-20 w-20 text-streak fill-streak" aria-hidden />
          </m.div>
          <UiButton onClick={() => setStreakModal(0)}>Keep going</UiButton>
        </DialogContent>
      </Dialog>
      <Dialog
        open={unlockedModal.length > 0}
        onOpenChange={(o) => {
          if (!o) setUnlockedModal([]);
        }}
      >
        <DialogContent className="text-center">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2">
              <Trophy className="text-warning" aria-hidden /> Achievement unlocked
            </DialogTitle>
            <DialogDescription>{unlockedModal.join(", ")}</DialogDescription>
          </DialogHeader>
          <m.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 16 }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-warning/20"
          >
            <Flame className="h-10 w-10 text-warning" aria-hidden />
          </m.div>
          <UiButton onClick={() => setUnlockedModal([])}>Continue</UiButton>
        </DialogContent>
      </Dialog>
    </>
  );
};
function ConfettiEffect({ enabled }: { enabled: boolean }) {
  const fired = useRef(false);
  if (enabled && !fired.current) {
    fired.current = true;
    void import("canvas-confetti")
      .then((m) => {
        const fire = m.default;
        fire({ particleCount: 120, spread: 75, origin: { y: 0.6 } });
      })
      .catch(() => undefined);
  }
  return null;
}
