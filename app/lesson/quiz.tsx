"use client";

import { useState, useTransition } from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";
import Confetti from "react-confetti";
import { useAudio, useMount, useWindowSize } from "react-use";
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
  const { width, height } = useWindowSize();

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
    const uncompletedIndex = challenges.findIndex(
      (challenge) => !challenge.completed
    );

    return uncompletedIndex === -1 ? 0 : uncompletedIndex;
  });

  const [selectedOption, setSelectedOption] = useState<number>();
  const [status, setStatus] = useState<"none" | "wrong" | "correct">("none");

  const challenge = challenges[activeIndex];
  const options = challenge?.challengeOptions ?? [];

  const onNext = () => {
    if (activeIndex + 1 >= challenges.length) track("lesson_completed", { lessonId, challenges: challenges.length });
    setActiveIndex((current) => current + 1);
  };
  const speakText = (text: string) => { try { const u = new SpeechSynthesisUtterance(text); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { /* speechSynthesis unsupported */ } };
  const startSpeaking = () => {
    const w = window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null; start: () => void } };
    const Ctor = w.webkitSpeechRecognition;
    if (!Ctor) { toast.message("Speech recognition is not available in this browser."); return; }
    const rec = new Ctor(); rec.lang = "en-US";
    const correct = options.find(o=>o.correct);
    rec.onresult = (e) => { const said = e.results[0][0].transcript.trim().toLowerCase(); const target = (correct?.text ?? "").toLowerCase(); if (correct && said && (target.includes(said) || said.includes(target))) setSelectedOption(correct.id); else toast.message("Try again — listen to the word and repeat it."); };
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

            if (response?.unlocked?.length) toast.success(`Achievement unlocked: ${response.unlocked.join(", ")}`);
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
        <Confetti
          recycle={false}
          numberOfPieces={500}
          tweenDuration={10_000}
          width={width}
          height={height}
        />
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

          <h1 className="text-lg font-bold text-neutral-700 lg:text-3xl">
            Great job! <br /> You&apos;ve completed the lesson.
          </h1>

          <div className="flex w-full items-center gap-x-4">
            <ResultCard variant="points" value={challenges.length * 10} />
            <ResultCard
              variant="hearts"
              value={userSubscription?.isActive ? Infinity : hearts}
            />
          </div>
        </div>

        <Footer
          lessonId={lessonId}
          status="completed"
          onCheck={() => router.push("/learn")}
        />
      </>
    );
  }

  const title =
    challenge.type === "ASSIST"
      ? "Select the correct meaning"
      : challenge.question;

  return (
    <>
      {incorrectAudio}
      {correctAudio}
      <Header
        hearts={hearts}
        percentage={percentage}
        hasActiveSubscription={!!userSubscription?.isActive}
      />

      <div className="flex-1">
        <div className="flex h-full items-center justify-center">
          <div className="flex w-full flex-col gap-y-12 px-6 lg:min-h-[350px] lg:w-[600px] lg:px-0">
            <h1 className="text-center text-lg font-bold text-neutral-700 lg:text-start lg:text-3xl">
              {title}
            </h1>

            <div>
              {challenge.type === "ASSIST" && (
                <QuestionBubble question={challenge.question} />
              )}
              {challenge.type === "LISTEN" && (<div className="mb-4"><button type="button" className="rounded-xl border-2 px-4 py-2 font-bold" onClick={()=>{ const c = options.find(o=>o.correct); if (c) speakText(c.text); }} aria-label="Play the word you need to pick">🔊 Listen</button></div>)}
              {challenge.type === "SPEAK" && (<div className="mb-4"><button type="button" className="rounded-xl border-2 px-4 py-2 font-bold" onClick={startSpeaking} aria-label="Speak the answer">🎤 Speak (Web Speech API)</button></div>)}
              {challenge.type === "TYPE" && (<form className="mb-4 flex gap-2" onSubmit={(e)=>{ e.preventDefault(); const input = new FormData(e.currentTarget).get("typed"); const c = options.find(o=>o.correct); const norm = (s: unknown)=>String(s??"").trim().toLowerCase(); if (c && (norm(input)===norm(c.text) || norm(input)===norm(c.romanization))) setSelectedOption(c.id); else if (options[0]) setSelectedOption(options[0].id); }}><label className="sr-only" htmlFor="type-answer">Type the answer</label><input id="type-answer" name="typed" aria-label="Type the answer" className="w-full rounded-xl border-2 px-3 py-2" placeholder="Type the word" /><button type="submit" className="rounded-xl border-2 px-3 font-bold">Set answer</button></form>)}
              <Challenge
                options={options}
                onSelect={onSelect}
                status={status}
                selectedOption={selectedOption}
                disabled={pending}
                type={challenge.type}
              />
              {status !== "none" && challenge.explanation && (<p role="status" className="mt-4 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">{challenge.explanation}</p>)}
              <div className="mt-3"><ReportMistake challengeId={challenge.id} /></div>
            </div>
          </div>
        </div>
      </div>

      <Footer
        disabled={pending || !selectedOption}
        status={status}
        onCheck={onContinue}
      />
    </>
  );
};