"use client";

import { MissionLaunchDiagnosticsV1, recordMissionLaunchStageV1 } from "@/components/mission-launch-diagnostics-v1";

import { ReportQuestionV1 } from "@/components/learning/report-question-v1";
import { Check, X, Circle, Flame, Sparkles, ArrowLeft } from "lucide-react";
import Link from 'next/link';
import { missionResumeIndexV1 } from "@/lib/learning/mission-journey-v1";
import { DiscoveryCard, type DiscoveryPayload } from "@/components/learning/learning-card-v1";

import { ExpressMissionContext } from "@/components/express-mission-context";
import { type ExpressMissionContext as SessionContext } from "@/lib/learning/express-session-presentation";
import { calculateMissionGameplayV2 } from "@/lib/gamification/mission-gameplay-v2";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Input,
} from "@/components/ui/input";

type MissionRole =
  | "discovery"
  | "comprehension"
  | "reactivation"
  | "challenge";

type Option = {
  id: string;
  label: string;
};

type Interaction = {
  id: string;

  interactionType:
    | "qcm"
    | "true_false"
    | "short_answer";

  prompt: string;

  publicPayload: {
    options?: Option[];
    placeholder?: string;
  };

  baseDifficulty: number;
  v411PresentationId?: string;
};

export type MissionRunnerStep = {
  id: string;
  position: number;
  role: MissionRole;

  publicPayload: DiscoveryPayload;

  interaction:
    | Interaction
    | null;
};

type Mission = {
  id: string;
  title: string;
  description: string | null;
  estimatedDurationSeconds: number;
};

type LearningState = {
  mastery: number;
  confidence: number;

  state:
    | "learning"
    | "fragile"
    | "mastered";

  nextReviewAt: string;
};

type AttemptResponse = {
  attemptId: string;
  isCorrect: boolean;
  explanation: string | null;

  attemptNumber?: number;
  missionRunId?: string | null;
  missionStepId?: string | null;

  learningState:
    | LearningState
    | null;
};

type MissionQuestionPresentation = {
  versioned: boolean;
  questions?: Array<{ stepId: string; interaction: Interaction; v411PresentationId?: string }>;
};

type MissionCombinedLaunchResponse = {
  run: MissionStartResponse;
  presentation: MissionQuestionPresentation;
};

type MissionStartResponse = {
  missionRunId: string;

  status:
    "in_progress";

  startedAt: string;

  resumed: boolean;
};

type MissionCompletionResponse = {
  missionRunId: string;

  status:
    "completed";

  correctAnswers: number;
  totalAnswers: number;

  completedAt: string;

  alreadyCompleted: boolean;

  xpAwarded: number;
  xpEventCreated: boolean;
  totalXp: number;

  playerProgress: {
    level: number;
    totalXp: number;

    currentLevelXp: number;
    nextLevelXp: number;

    xpIntoLevel: number;
    xpNeededForLevel: number;
    xpRemaining: number;

    progress: number;
  };

  streak: {
    currentStreak: number;
    longestStreak: number;

    lastActiveDate:
      string | null;

    activityDate: string;

    timezone: string;

    streakEventCreated:
      boolean;
  };
};

type Props = {
  resume?: { missionRunId: string; answeredStepIds: string[]; answers?: Array<{ missionStepId: string; isCorrect: boolean }> } | null;
  mission: Mission;

  steps:
    MissionRunnerStep[];

  sessionId?:
    string | null;

  sessionContext?: SessionContext | null;
  sessionType?: "express" | "review";
  sessionGameplayPrefixAnswers?: boolean[];
};

const ROLE_LABELS: Record<
  MissionRole,
  string
> = {
  discovery:
    "Découvrir",

  comprehension:
    "Comprendre",

  reactivation:
    "Réactiver",

  challenge:
    "Challenge",
};

function getStateLabel(
  state:
    LearningState["state"],
) {
  switch (state) {
    case "mastered":
      return "Maîtrisé";

    case "fragile":
      return "À consolider";

    default:
      return "En apprentissage";
  }
}

function SessionMissionTransition({
  sessionId, position, totalSlots, completedSession, correctAnswers, totalAnswers, sessionType,
}: {
  sessionId: string; position: number; totalSlots: number; completedSession: boolean;
  correctAnswers: number; totalAnswers: number;
  sessionType: "express" | "review";
}) {
  const [transitionError, setTransitionError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (sessionType === "review") {
      const timer = window.setTimeout(() => {
        window.location.replace(`/review/continue?sessionId=${encodeURIComponent(sessionId)}`);
      }, 650);
      return () => { cancelled = true; window.clearTimeout(timer); };
    }

    // Acknowledge Mission completion before this component mounts. Resolve
    // the next authoritative slot directly, rather than loading /continue,
    // hydrating it, POSTing /next there and loading yet another route.
    async function advanceExpress() {
      const [response] = await Promise.all([
        fetch("/api/sessions/express-v1/next", {
          method: "POST",
          signal: AbortSignal.timeout(20_000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        }),
        new Promise<void>(resolve => window.setTimeout(resolve, 650)),
      ]);
      if (!response.ok) throw new Error("Next Mission unavailable");
      const next = await response.json() as { completed: boolean; mission?: { id: string } };
      if (cancelled) return;
      if (next.completed) {
        window.location.replace(`/express/continue?sessionId=${encodeURIComponent(sessionId)}`);
      } else if (typeof next.mission?.id === "string") {
        window.location.replace(`/missions/${encodeURIComponent(next.mission.id)}?sessionId=${encodeURIComponent(sessionId)}`);
      } else {
        throw new Error("Missing next Mission");
      }
    }
    void advanceExpress().catch(error => {
      if (!cancelled) {
        console.error("Unable to advance Express mission", error);
        setTransitionError(true);
      }
    });
    return () => { cancelled = true; };
  }, [sessionId, sessionType, retry]);

  return (
    <div className="mission-design-v1 mx-auto max-w-xl space-y-5 px-2 py-8 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2" data-testid="session-mission-transition" aria-live="polite">
      <div className="space-y-2">
        <p className="euresia-eyebrow">{sessionType === "review" ? (completedSession ? "Révision terminée" : `NOTION ${position} / ${totalSlots} RÉVISÉE`) : completedSession ? "Session terminée" : `Mission ${position} / ${totalSlots} terminée`}</p>
        <p className="text-lg font-semibold">{correctAnswers} / {totalAnswers} bonnes réponses</p>
      </div>
      <div className="flex items-center justify-center gap-2" role="img" aria-label={`${position} ${sessionType === "review" ? "notions révisées" : "missions terminées"} sur ${totalSlots}`}>
        {Array.from({ length: totalSlots }, (_, index) => {
          const complete = index < position;
          return <span key={index} aria-hidden="true" className="flex items-center gap-2">
            {index > 0 && <span className={`h-px w-8 ${complete ? "bg-foreground" : "bg-border"}`} />}
            <span className={`flex size-4 items-center justify-center rounded-full border ${complete ? "border-foreground bg-foreground" : "border-muted-foreground bg-background"}`}>
              {complete && <Check className="size-3 text-background" />}
            </span>
          </span>;
        })}
      </div>
      <p className="text-sm text-muted-foreground" role="status">{transitionError ? "La mission suivante met trop de temps à répondre." : completedSession ? "Ouverture de tes résultats…" : "Mission suivante…"}</p>
      {transitionError && (
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => { setTransitionError(false); setRetry(n => n + 1); }}>Réessayer</Button>
          <Link href={sessionType === "review"
            ? `/review/continue?sessionId=${encodeURIComponent(sessionId)}`
            : `/express/continue?sessionId=${encodeURIComponent(sessionId)}`}
            className="progression-link">Reprendre manuellement</Link>
        </div>
      )}
    </div>
  );
}

export function MissionRunner({
  mission,
  steps: initialSteps,
  sessionId = null,
  sessionContext = null,
  sessionType = "express",
  sessionGameplayPrefixAnswers = [],
  resume = null,
}: Props) {
  const [steps, setSteps] = useState(initialSteps);
  const [
    missionRunId,
    setMissionRunId,
  ] =
    useState<
      string | null
    >(null);

  const [
    isStartingMission,
    setIsStartingMission,
  ] =
    useState(true);

  const [
    startError,
    setStartError,
  ] =
    useState<
      string | null
    >(null);

  const [
    currentIndex,
    setCurrentIndex,
  ] =
    useState(() => missionResumeIndexV1(steps, resume?.answeredStepIds ?? []));

  const [
    isFinished,
    setIsFinished,
  ] =
    useState(false);

  const [
    missionCompletion,
    setMissionCompletion,
  ] =
    useState<
      MissionCompletionResponse | null
    >(null);

  const [
    selectedOption,
    setSelectedOption,
  ] =
    useState<
      string | null
    >(null);

  const [
    booleanAnswer,
    setBooleanAnswer,
  ] =
    useState<
      boolean | null
    >(null);

  const [
    shortAnswer,
    setShortAnswer,
  ] =
    useState("");

  const [
    result,
    setResult,
  ] =
    useState<
      AttemptResponse | null
    >(null);

  const [
    attemptResults,
    setAttemptResults,
  ] =
    useState<
      AttemptResponse[]
    >([]);

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(false);

  const [
    isCompleting,
    setIsCompleting,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  const [startRetry, setStartRetry] = useState(0);
  const [gameplayAnswers, setGameplayAnswers] = useState<boolean[]>(() => (resume?.answers ?? []).map(answer => answer.isCorrect));
  const answerPending = useRef(false);
  const completionPending = useRef(false);
  const feedbackTimer = useRef<number | null>(null);

  const startedAtRef =
    useRef<number>(
      Date.now(),
    );

  const currentStep =
    steps[currentIndex];

  // -------------------------------------------------------
  // Start / resume Mission
  // -------------------------------------------------------

  useEffect(() => {
    let cancelled =
      false;

    async function startMission() {
      setIsStartingMission(
        true,
      );

      setStartError(
        null,
      );

      try {
        // Preview-only transport experiment. Both authoritative route handlers
        // still execute in sequence server-side, with their original ownership,
        // ordering, version and receipt checks.
        const combinedEnabled = process.env.NEXT_PUBLIC_EURESIA_COMBINED_LAUNCH_V1 === "1";
        const requestInit: RequestInit = {
          method: "POST",
          signal: AbortSignal.timeout(20_000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contentProtocolVersion: 2,
            missionId: mission.id,
            sessionId,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        };
        const runRequestAt = performance.now();
        let usedCombined = combinedEnabled;
        let response: Response;

        if (combinedEnabled) {
          response = await fetch("/api/mission-runs/start-with-questions", requestInit);
          // Misconfigured preview must never strand the player: fall back to
          // the existing original two-request flow on missing route only.
          if (response.status === 404) {
            usedCombined = false;
            response = await fetch("/api/mission-runs/start", requestInit);
          }
        } else {
          response = await fetch("/api/mission-runs/start", requestInit);
        }

        recordMissionLaunchStageV1(usedCombined ? "combined" : "start",
          performance.now() - runRequestAt, response.headers.get("Server-Timing"));
        const data = (await response.json()) as
          | MissionStartResponse
          | MissionCombinedLaunchResponse
          | { error?: string };

        if (!response.ok) {
          throw new Error("Impossible de démarrer la mission. Réessaie dans un instant.");
        }

        if (!cancelled) {
          const startData = usedCombined
            ? (data as MissionCombinedLaunchResponse).run
            : (data as MissionStartResponse);
          if (!startData || typeof startData.missionRunId !== "string" || !startData.missionRunId) {
            throw new Error("Invalid Mission run");
          }

          let questionData: MissionQuestionPresentation;
          if (usedCombined) {
            // Already authorized and signed by the original question handler.
            questionData = (data as MissionCombinedLaunchResponse).presentation;
            if (!questionData?.versioned || !Array.isArray(questionData.questions)) {
              throw new Error("Questions indisponibles");
            }
          } else {
            // Legacy path remains fully available outside the preview flag.
            const questionsRequestAt = performance.now();
            const questionsResponse = await fetch("/api/mission-runs/questions", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ missionRunId: startData.missionRunId }),
            });
            recordMissionLaunchStageV1("questions", performance.now() - questionsRequestAt, questionsResponse.headers.get("Server-Timing"));
            if (!questionsResponse.ok) throw new Error("Questions indisponibles");
            questionData = await questionsResponse.json() as MissionQuestionPresentation;
          }

          if (questionData.versioned) {
            const byStep = new Map(questionData.questions?.map(q =>
              [q.stepId, { ...q.interaction, v411PresentationId: q.v411PresentationId }]));
            if (initialSteps.some(step => step.interaction && !byStep.has(step.id))) {
              throw new Error("Version incomplète");
            }
            setSteps(initialSteps.map(step =>
              ({ ...step, interaction: step.interaction ? byStep.get(step.id)! : null })));
          }
          if (resume && resume.missionRunId !== startData.missionRunId) { setCurrentIndex(0); setGameplayAnswers([]); }
          setMissionRunId(
            startData
              .missionRunId,
          );
        }
      } catch (err) {
        if (
          !cancelled
        ) {
          console.error("Unable to start mission", err);
          setStartError("Impossible de démarrer la mission. Réessaie dans un instant.");
        }
      } finally {
        if (
          !cancelled
        ) {
          setIsStartingMission(
            false,
          );
        }
      }
    }

    void startMission();

    return () => {
      cancelled =
        true;
    };
  }, [
    mission.id,
    initialSteps,
    sessionId,
    startRetry,
    resume,
  ]);

  // -------------------------------------------------------
  // Reset interaction UI between steps
  // -------------------------------------------------------

  useEffect(() => {
    setSelectedOption(
      null,
    );

    setBooleanAnswer(
      null,
    );

    setShortAnswer(
      "",
    );

    setResult(
      null,
    );
    setError(
      null,
    );

    startedAtRef.current =
      Date.now();
  }, [
    currentIndex,
  ]);

  // Ensure a late feedback timeout cannot skip the next question, or fire
  // after this Mission unmounts. Manual advance and pause clear it as well.
  useEffect(() => () => {
    if (feedbackTimer.current !== null) {
      window.clearTimeout(feedbackTimer.current);
      feedbackTimer.current = null;
    }
  }, [currentIndex]);

  // -------------------------------------------------------
  // Loading Mission run
  // -------------------------------------------------------

  if (
    isStartingMission
  ) {
    return (
      <Card>
        <CardHeader className="p-4">
          <CardDescription>
            {mission.title}
          </CardDescription>

          <CardTitle>
            Préparation de ta
            mission…
          </CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            On prépare la suite.
          </p>
          <MissionLaunchDiagnosticsV1 phase="preparing" />
        </CardContent>
      </Card>
    );
  }

  if (
    startError ||
    !missionRunId
  ) {
    return (
      <Card>
        <CardHeader className="p-4">
          <CardTitle>
            Impossible de démarrer
            la mission
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <p role="alert" className="text-sm text-red-500">
            {startError ??
              "Impossible de démarrer la mission."}
          </p>
          <Button className="min-h-11 w-full" onClick={() => { setIsStartingMission(true); setStartRetry(value => value + 1); }}>Réessayer</Button>
          <MissionLaunchDiagnosticsV1 phase="error" />
        </CardContent>
      </Card>
    );
  }

  function goNext() {
    if (
      currentIndex <
      steps.length - 1
    ) {
      setCurrentIndex(
        (index) =>
          index === currentIndex ? index + 1 : index,
      );
    }
  }

  function clearFeedbackTimer() {
    if (feedbackTimer.current !== null) {
      window.clearTimeout(feedbackTimer.current);
      feedbackTimer.current = null;
    }
  }

  function continueFromFeedback() {
    clearFeedbackTimer();
    if (currentIndex === steps.length - 1) {
      void completeMission();
    } else {
      goNext();
    }
  }

  // -------------------------------------------------------
  // Complete Mission server-side
  // -------------------------------------------------------

  async function completeMission() {
    if (
      completionPending.current ||
      !missionRunId
    ) {
      return;
    }

    completionPending.current = true;
    setIsCompleting(
      true,
    );

    setError(
      null,
    );

    try {
      const response =
        await fetch(
          "/api/mission-runs/complete",
          {
            method:
              "POST",
            signal: AbortSignal.timeout(20_000),

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                missionRunId,
              }),
          },
        );

      const data =
        (await response.json()) as
          | MissionCompletionResponse
          | {
              error?: string;
              completedSteps?: number;
              requiredSteps?: number;
            };

      if (!response.ok) {
        if (
          "completedSteps" in
            data &&
          "requiredSteps" in
            data
        ) {
          throw new Error(
            `Mission incomplète (${data.completedSteps}/${data.requiredSteps})`,
          );
        }

        throw new Error(
          "Impossible de terminer la mission. Réessaie dans un instant.",
        );
      }

      const completion =
        data as MissionCompletionResponse;

      if (sessionId) {
        setMissionCompletion(completion);
        setIsFinished(true);
        return;
      }

      setMissionCompletion(
        completion,
      );

      setIsFinished(
        true,
      );
    } catch (err) {
      console.error("Mission request failed", err);
      setError("Impossible de terminer la mission. Réessaie dans un instant.");
    } finally {
      completionPending.current = false;
      setIsCompleting(false);
    }
  }

  if (!currentStep && !isFinished) {
    return <Card><CardHeader className="p-4"><CardTitle>Tout est enregistré.</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p>Termine la mission pour valider ta progression.</p>
        {error && <p role="alert">{error}</p>}
        <Button className="min-h-11 w-full whitespace-normal h-auto" disabled={isCompleting} onClick={() => { void completeMission(); }}>
          {isCompleting ? "Finalisation…" : "Terminer la mission"}
        </Button>
      </CardContent></Card>;
  }

  // -------------------------------------------------------
  // Mission completed
  // -------------------------------------------------------

  if (
    isFinished &&
    missionCompletion
  ) {
    const gameplay = calculateMissionGameplayV2(gameplayAnswers);
    if (sessionId) {
      const position = sessionContext?.position ?? 1;
      const totalSlots = sessionContext?.totalSlots ?? position;
      const completedSession = position >= totalSlots;
      return <SessionMissionTransition
        sessionId={sessionId}
        position={position}
        totalSlots={totalSlots}
        completedSession={completedSession}
        correctAnswers={gameplay.correctAnswers}
        totalAnswers={gameplay.totalAnswers}
        sessionType={sessionType}
      />;
    }
  }
  if (
    isFinished &&
    missionCompletion
  ) {
    const finalLearningState =
      [
        ...attemptResults,
      ]
        .reverse()
        .find(
          (attempt) =>
            attempt.learningState,
        )
        ?.learningState ??
      null;

    return (
      <div className="mission-design-v1 min-w-0 space-y-4 text-sm">
        <Card className="euresia-session-completion">
          <CardHeader className="p-4">
            <CardDescription>
              Mission terminée
            </CardDescription>

            <CardTitle className="text-[28px] leading-tight">
              <Check aria-hidden="true" className="mb-2 size-6 text-brand-link" />{mission.title}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 px-4 pb-4">
            <div className="grid grid-cols-1 gap-3 min-[375px]:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">
                  Réponses
                </p>

                <p className="mt-1 text-2xl font-semibold">
                  {
                    missionCompletion
                      .correctAnswers
                  }
                  /
                  {
                    missionCompletion
                      .totalAnswers
                  }
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">
                  Connaissance
                </p>

                <p className="mt-1 font-semibold">
                  {finalLearningState
                    ? getStateLabel(
                        finalLearningState
                          .state,
                      )
                    : "—"}
                </p>
              </div>
            </div>

            <div className="rounded-card border p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Récompense
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    <Sparkles aria-hidden="true" className="mr-1 inline size-4 text-brand-link" />+
                    {
                      missionCompletion
                        .xpAwarded
                    }{" "}
                    XP
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    Niveau
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {
                      missionCompletion
                        .playerProgress
                        .level
                    }
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {
                      missionCompletion
                        .playerProgress
                        .xpIntoLevel
                    }
                    {" / "}
                    {
                      missionCompletion
                        .playerProgress
                        .xpNeededForLevel
                    }
                    {" XP"}
                  </span>

                  <span>
                    Encore{" "}
                    {
                      missionCompletion
                        .playerProgress
                        .xpRemaining
                    }
                    {" XP"}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-[width] [transition-duration:var(--motion-reward)] motion-reduce:transition-none"
                    style={{
                      width: `${
                        missionCompletion
                          .playerProgress
                          .progress *
                        100
                      }%`,
                    }}
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  {
                    missionCompletion
                      .totalXp
                  }
                  {" XP gagnés"}
                </p>
              </div>
            </div>

            <div className="rounded-card border p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Série quotidienne
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    <Flame aria-hidden="true" className="inline size-5 text-brand-link" />{" "}
                    {
                      missionCompletion
                        .streak
                        .currentStreak
                    }{" "}
                    {missionCompletion
                      .streak
                      .currentStreak ===
                    1
                      ? "jour"
                      : "jours"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    Record
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {
                      missionCompletion
                        .streak
                        .longestStreak
                    }
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm text-muted-foreground">
                {missionCompletion
                  .streak
                  .streakEventCreated
                  ? "Journée validée"
                  : "Journée déjà validée aujourd’hui"}
              </p>
            </div>



            <Button
              className="min-h-11 h-auto w-full whitespace-normal"
              onClick={() => {
                window.location.href =
                  sessionId
                    ? `/express/continue?sessionId=${encodeURIComponent(
                        sessionId,
                      )}`
                    : "/jeu";
              }}
            >
              {sessionId
                ? "Continuer la session"
                : "Terminer"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // -------------------------------------------------------
  // Current interaction
  // -------------------------------------------------------

  if (!currentStep) return null;

  const interaction =
    currentStep.interaction;

  const progress =
    ((currentIndex + 1) /
      steps.length) *
    100;
  const sessionGameplayAnswers = sessionId ? [...sessionGameplayPrefixAnswers, ...gameplayAnswers] : gameplayAnswers;
  const missionGameplay = calculateMissionGameplayV2(gameplayAnswers);
  const sessionGameplay = calculateMissionGameplayV2(sessionGameplayAnswers);

  const canSubmit =
    interaction?.interactionType ===
    "qcm"
      ? selectedOption !==
        null
      : interaction
            ?.interactionType ===
          "true_false"
        ? booleanAnswer !==
          null
        : interaction
              ?.interactionType ===
            "short_answer"
          ? shortAnswer
              .trim()
              .length > 0
          : false;

  // -------------------------------------------------------
  // Submit attempt
  // -------------------------------------------------------

  async function submitAnswer(
    override?: {
      selectedOption?: string;
      booleanAnswer?: boolean;
      shortAnswer?: string;
    },
  ) {
    const resolvedSelectedOption =
      override?.selectedOption ??
      selectedOption;

    const resolvedBooleanAnswer =
      override?.booleanAnswer ??
      booleanAnswer;

    const resolvedShortAnswer =
      override?.shortAnswer ??
      shortAnswer;

    const resolvedCanSubmit =
      interaction?.interactionType ===
      "qcm"
        ? resolvedSelectedOption !==
          null
        : interaction
              ?.interactionType ===
            "true_false"
          ? resolvedBooleanAnswer !==
            null
          : interaction
                ?.interactionType ===
              "short_answer"
            ? resolvedShortAnswer
                .trim()
                .length >
              0
            : false;

    if (
      !interaction ||
      !resolvedCanSubmit ||
      answerPending.current ||
      error ||
      result ||
      !missionRunId
    ) {
      return;
    }

    answerPending.current = true;
    setIsLoading(
      true,
    );

    setError(
      null,
    );

    try {
      let answerPayload:
        | {
            selected_option:
              string;
          }
        | {
            value:
              boolean;
          }
        | {
            value:
              string;
          };

      switch (
        interaction
          .interactionType
      ) {
        case "qcm":
          answerPayload = {
            selected_option:
              resolvedSelectedOption!,
          };

          break;

        case "true_false":
          answerPayload = {
            value:
              resolvedBooleanAnswer!,
          };

          break;

        case "short_answer":
          answerPayload = {
            value:
              resolvedShortAnswer.trim(),
          };

          break;
      }

      const responseTimeMs =
        Date.now() -
        startedAtRef.current;

      const response =
        await fetch(
          "/api/attempts",
          {
            method:
              "POST",
            signal: AbortSignal.timeout(20_000),

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                interactionId:
                  interaction.id,

                answerPayload,

                responseTimeMs,

                hintUsed:
                  false,

                missionRunId,

                missionStepId:
                  currentStep.id,

                ...(interaction.v411PresentationId ? {v411PresentationId:interaction.v411PresentationId} : {}),
              }),
          },
        );

      const data =
        (await response.json()) as
          | AttemptResponse
          | {
              error?: string;
            };

      if (!response.ok) {
        throw new Error(
          "Impossible de valider la réponse. Réessaie dans un instant.",
        );
      }

      const attempt =
        data as AttemptResponse;

      setResult(attempt);

      const interactiveIndex = steps.slice(0, currentIndex + 1).filter(step => step.role !== "discovery").length - 1;
      setGameplayAnswers(previous => { const next = [...previous]; next[interactiveIndex] = attempt.isCorrect; return next; });

      setAttemptResults(
        (previous) => [
          ...previous,
          attempt,
        ],
      );

      // Never advance before the server acknowledges the answer.
      // Correct answers continue quickly. Incorrect answers display the
      // explanation indefinitely until the player explicitly clicks "Suivant".
      clearFeedbackTimer();
      if (attempt.isCorrect) {
        feedbackTimer.current = window.setTimeout(continueFromFeedback, 650);
      }
    } catch (err) {
      console.error("Mission request failed", err);
      setError("Impossible de confirmer l’enregistrement de ta réponse. Reprends la mission pour vérifier où tu en es.");
    } finally {
      answerPending.current = false;
      setIsLoading(
        false,
      );
    }
  }

  return (
    <div className="mission-design-v1 min-w-0 space-y-4 text-sm">
      <MissionLaunchDiagnosticsV1 />
      <Link href="/jeu" className="mission-exit progression-link gap-2 rounded-control px-3"><ArrowLeft aria-hidden="true" className="size-4" />{missionRunId ? 'Reprendre plus tard' : 'Retour à l’accueil'}</Link>

      {/* Header */}

      <header className="mission-focus-header space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="euresia-eyebrow">{sessionContext ? sessionType === "review" ? "Révision" : "Mission du jour" : "Entraînement"}</p>
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>Étape {currentIndex + 1} sur {steps.length} · {currentStep.role === "challenge" ? "Question finale" : sessionType === "review" && currentStep.role === "discovery" ? "Renforcer" : ROLE_LABELS[currentStep.role]}</span><span>Score mission {missionGameplay.score} pts</span>{sessionGameplay.finalCombo >= 2 && <span className="font-semibold text-foreground" aria-live="polite">Combo x{sessionGameplay.finalCombo}{sessionGameplay.finalCombo >= 3 ? " · En feu" : ""}</span>}</div>
        </div>
        {currentStep.role !== "discovery" && <h1 className="break-words text-xl font-bold leading-tight sm:text-2xl">{mission.title}</h1>}
        <ol aria-label="Parcours de la mission" className="mission-stepper hidden sm:flex">
          {steps.map((step, index) => <li key={step.id} aria-current={index === currentIndex ? "step" : undefined} data-complete={index < currentIndex}>
            <span aria-hidden="true" className="mission-step-dot">{index < currentIndex ? <Check className="size-3" /> : index + 1}</span>
            <span>{sessionType === "review" && step.role === "discovery" ? "Renforcer" : ROLE_LABELS[step.role]}</span>
          </li>)}
        </ol>
        <div className="euresia-session-progress h-1.5 overflow-hidden rounded-full bg-muted sm:hidden" role="progressbar" aria-label="Étapes de la mission" aria-valuenow={currentIndex + 1} aria-valuemin={0} aria-valuemax={steps.length}>
          <div className="h-full bg-primary transition-[width] [transition-duration:var(--motion-normal)] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
        {sessionContext && <ExpressMissionContext context={sessionContext} review={sessionType === "review"} />}
      </header>

      {/* Discovery */}

      {currentStep.role ===
        "discovery" && (
        <DiscoveryCard
          payload={currentStep.publicPayload}
          onContinue={goNext}
        />
      )}

      {/* Interaction */}

      {currentStep.role !==
        "discovery" &&
        interaction && (
          <Card>
            <CardHeader className="p-4">
              <CardDescription>
                {interaction.interactionType === "short_answer" ? "Écris ta réponse" : "Choisis ta réponse"}
              </CardDescription>

              <CardTitle className="text-xl leading-snug">
                {
                  interaction
                    .prompt
                }
              </CardTitle>
              {missionRunId && <ReportQuestionV1 key={currentStep.id} source="mission" sourceId={currentStep.id} contextId={missionRunId} />}
            </CardHeader>

            <CardContent className="space-y-4 px-4 pb-4">
              {/* QCM */}

              {interaction
                .interactionType ===
                "qcm" && (
                <div className="grid gap-3">
                  {(
                    interaction
                      .publicPayload
                      .options ??
                    []
                  ).map(
                    (option) => (
                      <Button
                        key={
                          option.id
                        }
                        type="button"
                        variant="outline"
                        aria-pressed={selectedOption === option.id}
                        data-selected={selectedOption === option.id}
                        className="product-answer-v1 min-h-11 h-auto justify-start whitespace-normal break-words px-4 py-3 text-left"
                        disabled={
                          Boolean(
                            result,
                          ) ||
                          isLoading
                        }
                        onClick={() => {
                          setSelectedOption(
                            option.id,
                          );

                          void submitAnswer(
                            {
                              selectedOption:
                                option.id,
                            },
                          );
                        }}
                      >
                        <Circle aria-hidden="true" className="shrink-0" />
                        {option.label}
                        {selectedOption === option.id && <span className="sr-only">Réponse sélectionnée</span>}
                      </Button>
                    ),
                  )}
                </div>
              )}

              {/* True / False */}

              {interaction
                .interactionType ===
                "true_false" && (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="product-answer-v1"
                    aria-pressed={booleanAnswer === true}
                    data-selected={booleanAnswer === true}
                    disabled={
                      Boolean(
                        result,
                      ) ||
                      isLoading
                    }
                    onClick={() => {
                      setBooleanAnswer(
                        true,
                      );

                      void submitAnswer(
                        {
                          booleanAnswer:
                            true,
                        },
                      );
                    }}
                  >
                    <Circle aria-hidden="true" /> Vrai
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="product-answer-v1"
                    aria-pressed={booleanAnswer === false}
                    data-selected={booleanAnswer === false}
                    disabled={
                      Boolean(
                        result,
                      ) ||
                      isLoading
                    }
                    onClick={() => {
                      setBooleanAnswer(
                        false,
                      );

                      void submitAnswer(
                        {
                          booleanAnswer:
                            false,
                        },
                      );
                    }}
                  >
                    <Circle aria-hidden="true" /> Faux
                  </Button>
                </div>
              )}

              {/* Short answer */}

              {interaction
                .interactionType ===
                "short_answer" && (
                <Input
                  aria-label={interaction.prompt}
                  type="text"
                  autoComplete="off"
                  name="quiz-answer"
                  value={
                    shortAnswer
                  }
                  disabled={
                    Boolean(
                      result,
                    ) ||
                    isLoading
                  }
                  placeholder={
                    interaction
                      .publicPayload
                      .placeholder ??
                    "Ta réponse…"
                  }
                  onChange={(
                    event,
                  ) =>
                    setShortAnswer(
                      event
                        .target
                        .value,
                    )
                  }
                  onKeyDown={(
                    event,
                  ) => {
                    if (
                      event.key ===
                        "Enter" &&
                      canSubmit &&
                      !result &&
                      !isLoading
                    ) {
                      void submitAnswer();
                    }
                  }}
                />
              )}

              {!result &&
                interaction
                  .interactionType ===
                  "short_answer" && (
                  <Button
                    className="min-h-11 h-auto w-full whitespace-normal"
                    disabled={
                      !canSubmit ||
                      isLoading
                    }
                    onClick={() => {
                      void submitAnswer();
                    }}
                  >
                    {isLoading
                      ? "Validation…"
                      : "Valider"}
                  </Button>
                )}

              {error && (
                <p role="alert" className="text-sm text-red-500">
                  {error}
                </p>
              )}
              {error && !result && <Button className="min-h-11 h-auto w-full whitespace-normal" onClick={() => window.location.reload()}>Reprendre la mission</Button>}

              {/* Feedback */}

              {result && (
                <div role="status" aria-live="polite" className="product-feedback-v1 space-y-3 rounded-control border p-4" data-correct={result.isCorrect}>
                  <p className="flex items-center gap-2 text-lg font-semibold">
                    {result.isCorrect ? <Check aria-hidden="true" className="size-5" /> : <X aria-hidden="true" className="size-5" />}
                  {result.isCorrect
                      ? "Bien joué."
                      : "Pas tout à fait."}
                    {result.isCorrect && <span className="ml-auto text-sm">{sessionGameplay.finalCombo >= 2 ? `Combo x${sessionGameplay.finalCombo} · ` : ""}+{100 + 25 * Math.min(sessionGameplay.finalCombo - 1, 4)} pts</span>}
                  </p>
                  {!result.isCorrect && calculateMissionGameplayV2(sessionId ? [...sessionGameplayPrefixAnswers, ...gameplayAnswers.slice(0, -1)] : gameplayAnswers.slice(0, -1)).finalCombo >= 2 && <p className="text-sm text-muted-foreground">Combo interrompu</p>}

                  {result
                    .explanation && (
                    <p className="text-sm leading-6 text-muted-foreground">
                      {
                        result
                          .explanation
                      }
                    </p>
                  )}

                  {result
                    .learningState && (
                    <div className="border-t pt-3">
                      <p className="text-sm">
                        {getStateLabel(
                          result
                            .learningState
                            .state,
                        )}
                      </p>
                    </div>
                  )}

                  {result.isCorrect && (
                    <p className="text-xs text-muted-foreground">
                      Suite…
                    </p>
                  )}

                  {result.isCorrect && error && (
                    <Button className="min-h-11 h-auto w-full whitespace-normal" disabled={isCompleting}
                      onClick={() => { void completeMission(); }}>
                      {isCompleting ? "Finalisation…" : "Réessayer de terminer la mission"}
                    </Button>
                  )}

                  {!result.isCorrect && (
                    <Button
                      className="min-h-11 h-auto w-full whitespace-normal"
                      disabled={isCompleting}
                      onClick={continueFromFeedback}
                    >
                      {currentIndex === steps.length - 1
                        ? isCompleting ? "Finalisation…" : sessionId ? "Continuer la session" : "Voir mes résultats"
                        : "Suivant"}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
    </div>
  );
}
