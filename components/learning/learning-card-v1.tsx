"use client";

import { useEffect, useRef, useState, type Ref } from "react";

import { Button } from "@/components/ui/button";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export type LearningCardPayloadV1 = {
  kind: "learning_card_v1";
  title: string;
  coreIdea: string;
  explanation: string;
  context: string;
  whyItMatters: string;
  body: string;
  memoryHook?: string;
};

export type LegacyDiscoveryPayload = {
  eyebrow?: string;
  title?: string;
  body?: string;
};

export type DiscoveryPayload = LearningCardPayloadV1 | LegacyDiscoveryPayload;

function isLearningCardV1(payload: Record<string, unknown>): payload is LearningCardPayloadV1 {
  return payload.kind === "learning_card_v1"
    && ["title", "coreIdea", "explanation", "context", "whyItMatters", "body"]
      .every((field) => typeof payload[field] === "string" && payload[field].trim().length > 0)
    && (payload.memoryHook === undefined || typeof payload.memoryHook === "string");
}

type LearningSection = {
  label: string;
  text?: string;
  emphasis?: boolean;
  memo?: boolean;
};

type Panel = 1 | 2 | 3;

function learningSections(payload: LearningCardPayloadV1): LearningSection[] {
  return [
    { label: "À retenir", text: payload.coreIdea, emphasis: true },
    { label: "Comprendre", text: payload.explanation },
    { label: "Contexte", text: payload.context },
    { label: "Pourquoi c'est important", text: payload.whyItMatters },
    { label: "Mémo", text: payload.memoryHook, memo: true },
  ];
}

function LearningSections({ sections, headingRef }: { sections: LearningSection[]; headingRef?: Ref<HTMLHeadingElement> }) {
  return sections.filter(({ text }) => typeof text === "string" && text.trim()).map(({ label, text, emphasis, memo }, index) => (
    <section key={label} aria-label={label} className={emphasis ? "space-y-2 rounded-lg bg-muted p-4" : memo ? "space-y-2 rounded-lg border p-4" : "space-y-2"}>
      <h2 ref={index === 0 ? headingRef : undefined} tabIndex={headingRef && index === 0 ? -1 : undefined}
        className={`text-base font-semibold${headingRef && index === 0 ? " focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" : ""}`}>{label}</h2>
      <p className={`whitespace-pre-line text-base leading-7${emphasis ? " font-medium" : ""}`}>{text}</p>
    </section>
  ));
}

function ContinueButton({ onContinue }: { onContinue?: () => void }) {
  return (
    <Button type="button" className="h-auto min-h-10 w-full whitespace-normal" onClick={onContinue}>
      Continuer vers la compréhension
    </Button>
  );
}

// Pure panel presentation, also exercised by the static rendering suite.
export function LearningCardMobilePanel({ payload, panel, onAdvance, onBack, onContinue, headingRef }: {
  payload: LearningCardPayloadV1;
  panel: Panel;
  onAdvance?: () => void;
  onBack?: () => void;
  onContinue?: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const sections = learningSections(payload);
  const visibleSections = panel === 1 ? sections.slice(0, 1) : panel === 2 ? sections.slice(1, 2) : sections.slice(2);
  return (
    <Card className="min-w-0 break-words [overflow-wrap:anywhere]">
      <CardHeader>
        <CardDescription>Découverte · {panel} / 3</CardDescription>
        {panel === 1 && <CardTitle>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
            {payload.title}
          </h1>
        </CardTitle>}
      </CardHeader>
      <CardContent className="space-y-6">
        <LearningSections sections={visibleSections} headingRef={panel > 1 ? headingRef : undefined} />
      </CardContent>
      <CardFooter className="flex-col gap-2">
        {panel === 3 ? <ContinueButton onContinue={onContinue} /> : (
          <Button type="button" className="h-auto min-h-10 w-full whitespace-normal" onClick={onAdvance}>
            {panel === 1 ? "Comprendre" : "Voir le contexte"}
          </Button>
        )}
        {panel > 1 && <Button type="button" variant="ghost" onClick={onBack}>Retour</Button>}
      </CardFooter>
    </Card>
  );
}

export function LearningCardV1({ payload, onContinue }: { payload: LearningCardPayloadV1; onContinue?: () => void }) {
  const [panel, setPanel] = useState<Panel>(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    if (shouldFocus.current) {
      headingRef.current?.focus();
      shouldFocus.current = false;
    }
  }, [panel]);

  function changePanel(next: Panel) {
    shouldFocus.current = true;
    setPanel(next);
  }

  return (
    <>
      <div className="md:hidden">
        <LearningCardMobilePanel payload={payload} panel={panel} headingRef={headingRef}
          onAdvance={() => changePanel(panel === 1 ? 2 : 3)}
          onBack={() => changePanel(panel === 3 ? 2 : 1)} onContinue={onContinue} />
      </div>
      <div className="hidden md:block">
        <Card className="min-w-0 break-words [overflow-wrap:anywhere]">
          <CardHeader>
            <CardDescription>Découverte</CardDescription>
            <CardTitle><h1 className="text-2xl leading-tight md:text-3xl">{payload.title}</h1></CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <LearningSections sections={learningSections(payload)} />
          </CardContent>
          <CardFooter><ContinueButton onContinue={onContinue} /></CardFooter>
        </Card>
      </div>
    </>
  );
}

// The same renderer is used by MissionRunner and static compatibility tests.
export function DiscoveryCard({ payload, onContinue }: { payload: unknown; onContinue?: () => void }) {
  const value = payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload as Record<string, unknown> : {};
  if (isLearningCardV1(value)) return <LearningCardV1 payload={value} onContinue={onContinue} />;

  return (
    <Card className="min-w-0 break-words [overflow-wrap:anywhere]">
      {(typeof value.eyebrow === "string" || typeof value.title === "string") && (
        <CardHeader>
          {typeof value.eyebrow === "string" && value.eyebrow.trim() && <CardDescription>{value.eyebrow}</CardDescription>}
          {typeof value.title === "string" && value.title.trim() && <CardTitle className="text-3xl">{value.title}</CardTitle>}
        </CardHeader>
      )}
      <CardContent className="pt-6">
        {typeof value.body === "string" && value.body.trim() && <p className="whitespace-pre-line leading-7 text-muted-foreground">{value.body}</p>}
      </CardContent>
      <CardFooter><ContinueButton onContinue={onContinue} /></CardFooter>
    </Card>
  );
}
