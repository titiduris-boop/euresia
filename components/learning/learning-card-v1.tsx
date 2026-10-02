"use client";

import { useEffect, useRef, useState, type Ref } from "react";

import { Lightbulb, Bookmark, ArrowRight } from "lucide-react";
import type { KnowledgeDiagramV1Data } from "@/lib/learning/knowledge-diagram-contract-v1";
import { KnowledgeDiagramV1 } from "./knowledge-diagram-v1";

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

export type LearningCardPayloadV2 = Omit<LearningCardPayloadV1, "kind"> & {
  kind: "learning_card_v2";
  keyPoints: string[];
  diagram?: KnowledgeDiagramV1Data;
  misconception?: { claim: string; correction: string };
};
type LearningCardPayload = LearningCardPayloadV1 | LearningCardPayloadV2;

export type LegacyDiscoveryPayload = {
  eyebrow?: string;
  title?: string;
  body?: string;
};

export type DiscoveryPayload = LearningCardPayload | LegacyDiscoveryPayload;

function isLearningCardV1(payload: Record<string, unknown>): payload is LearningCardPayloadV1 {
  return payload.kind === "learning_card_v1"
    && ["title", "coreIdea", "explanation", "context", "whyItMatters", "body"]
      .every((field) => typeof payload[field] === "string" && payload[field].trim().length > 0)
    && (payload.memoryHook === undefined || typeof payload.memoryHook === "string");
}

function isLearningCardV2(payload: Record<string, unknown>): payload is LearningCardPayloadV2 {
  return payload.kind === "learning_card_v2"
    && isLearningCardV1({ ...payload, kind: "learning_card_v1" })
    && Array.isArray(payload.keyPoints) && payload.keyPoints.length >= 3 && payload.keyPoints.length <= 4
    && payload.keyPoints.every(point => typeof point === "string" && point.trim().length > 0)
    && (payload.misconception === undefined || (payload.misconception !== null
      && typeof payload.misconception === "object"
      && "claim" in payload.misconception && typeof payload.misconception.claim === "string" && payload.misconception.claim.trim().length > 0
      && "correction" in payload.misconception && typeof payload.misconception.correction === "string" && payload.misconception.correction.trim().length > 0));
}

type LearningSection = {
  label: string;
  text?: string;
  points?: string[];
  misconception?: { claim: string; correction: string };
  emphasis?: boolean;
  memo?: boolean;
};

type Panel = 1 | 2 | 3;

function learningSections(payload: LearningCardPayload): LearningSection[] {
  return [
    { label: "À retenir", text: payload.coreIdea, emphasis: true },
    ...(payload.kind === "learning_card_v2" ? [
      { label: "Points clés", points: payload.keyPoints },
    ] : []),
    { label: "Comprendre", text: payload.explanation },
    { label: "Contexte", text: payload.context },
    { label: "Pourquoi c'est important", text: payload.whyItMatters },
    ...(payload.kind === "learning_card_v2" && payload.misconception ? [
      { label: "À ne pas confondre", misconception: payload.misconception },
    ] : []),
    { label: "Mémo", text: payload.memoryHook, memo: true },
  ];
}

function LearningSections({ sections, headingRef }: { sections: LearningSection[]; headingRef?: Ref<HTMLHeadingElement> }) {
  return sections
    .filter(({ text, points, misconception }) =>
      (Array.isArray(points) && points.length > 0)
      || misconception
      || (typeof text === "string" && text.trim()))
    .map(({ label, text, points, misconception, emphasis, memo }, index) => (
      <section key={label} aria-label={label}
        className={emphasis ? "learning-core-v1 space-y-2 rounded-control border border-primary/20 bg-primary/5 p-4" : misconception || memo ? "space-y-3 rounded-lg border p-4" : "space-y-2"}>
        <h2 ref={index === 0 ? headingRef : undefined} tabIndex={headingRef && index === 0 ? -1 : undefined}
          className={`text-base font-semibold${headingRef && index === 0 ? " focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" : ""}`}>{label}</h2>
        {points && <ul className="list-disc space-y-2 pl-5">{points.map((point, i) => <li key={i} className="text-[15px] leading-6">{point}</li>)}</ul>}
        {misconception && <>
          <p className="text-[15px] leading-6"><span className="font-medium">Idée reçue : </span>{misconception.claim}</p>
          <p className="text-[15px] leading-6"><span className="font-medium">Correction : </span>{misconception.correction}</p>
        </>}
        {typeof text === "string" && text.trim() && (
          <p className={`whitespace-pre-line text-[15px] leading-6${emphasis ? " font-medium" : ""}`}>{text}</p>
        )}
      </section>
    ));
}

function ContinueButton({ onContinue }: { onContinue?: () => void }) {
  return (
    <Button type="button" className="h-auto min-h-11 w-full whitespace-normal" onClick={onContinue}>
      Continuer vers la compréhension
    </Button>
  );
}

// Pure panel presentation, also exercised by the static rendering suite.
export function LearningCardMobilePanel({ payload, panel, onAdvance, onBack, onContinue, headingRef }: {
  payload: LearningCardPayload;
  panel: Panel;
  onAdvance?: () => void;
  onBack?: () => void;
  onContinue?: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  if (payload.kind === "learning_card_v2") return <LearningCardV3Panel payload={payload} panel={panel} onAdvance={onAdvance} onBack={onBack} onContinue={onContinue} headingRef={headingRef} />;
  const sections = learningSections(payload);
  const understandIndex = sections.findIndex(section => section.label === "Comprendre");
  const contextIndex = sections.findIndex(section => section.label === "Contexte");
  const visibleSections = panel === 1
    ? sections.slice(0, understandIndex)
    : panel === 2
      ? sections.slice(understandIndex, contextIndex)
      : sections.slice(contextIndex);
  return (
    <Card className="learning-design-v1 min-w-0 break-words [overflow-wrap:anywhere]">
      <CardHeader className="p-4">
        <CardDescription>Découverte · {panel} / 3</CardDescription>
        {panel === 1 && <CardTitle>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
            {payload.title}
          </h1>
        </CardTitle>}
      </CardHeader>
      <CardContent className="space-y-4 px-4 pb-4">
        <LearningSections sections={visibleSections} headingRef={panel > 1 ? headingRef : undefined} />
      </CardContent>
      <CardFooter className="flex-col gap-2 px-4 pb-4">
        {panel === 3 ? <ContinueButton onContinue={onContinue} /> : (
          <Button type="button" className="h-auto min-h-11 w-full whitespace-normal" onClick={onAdvance}>
            {panel === 1 ? "Comprendre" : "Voir le contexte"}
          </Button>
        )}
        {panel > 1 && <Button type="button" variant="ghost" className="min-h-11" onClick={onBack}>Retour</Button>}
      </CardFooter>
    </Card>
  );
}

export function LearningCardV1({ payload, onContinue }: { payload: LearningCardPayload; onContinue?: () => void }) {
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
        <Card className="learning-design-v1 min-w-0 break-words [overflow-wrap:anywhere]">
          <CardHeader className="p-4">
            <CardDescription>Découverte</CardDescription>
            <CardTitle><h1 className="text-2xl leading-tight md:text-3xl">{payload.title}</h1></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-4">
            <LearningSections sections={learningSections(payload)} />
          </CardContent>
          <CardFooter className="px-4 pb-4"><ContinueButton onContinue={onContinue} /></CardFooter>
        </Card>
      </div>
    </>
  );
}

// The same renderer is used by MissionRunner and static compatibility tests.
export function DiscoveryCard({ payload, onContinue }: { payload: unknown; onContinue?: () => void }) {
  const value = payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload as Record<string, unknown> : {};
  if (isLearningCardV2(value)) return <LearningCardV2 payload={value} onContinue={onContinue} />;
  if (isLearningCardV1(value)) return <LearningCardV1 payload={value} onContinue={onContinue} />;

  return (
    <Card className="learning-design-v1 min-w-0 break-words [overflow-wrap:anywhere]">
      {(typeof value.eyebrow === "string" || typeof value.title === "string") && (
        <CardHeader className="p-4">
          {typeof value.eyebrow === "string" && value.eyebrow.trim() && <CardDescription>{value.eyebrow}</CardDescription>}
          {typeof value.title === "string" && value.title.trim() && <CardTitle className="text-3xl">{value.title}</CardTitle>}
        </CardHeader>
      )}
      <CardContent className="pt-6">
        {typeof value.body === "string" && value.body.trim() && <p className="whitespace-pre-line leading-7 text-muted-foreground">{value.body}</p>}
      </CardContent>
      <CardFooter className="px-4 pb-4"><ContinueButton onContinue={onContinue} /></CardFooter>
    </Card>
  );
}

export function LearningCardV2({ payload, onContinue }: { payload: LearningCardPayloadV2; onContinue?: () => void }) {
  const [panel, setPanel] = useState<Panel>(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);
  useEffect(() => {
    if (shouldFocus.current) { headingRef.current?.focus(); shouldFocus.current = false; }
  }, [panel]);
  function changePanel(next: Panel) { shouldFocus.current = true; setPanel(next); }
  return <LearningCardV3Panel payload={payload} panel={panel} headingRef={headingRef}
    onAdvance={() => changePanel(panel === 1 ? 2 : 3)}
    onBack={() => changePanel(panel === 3 ? 2 : 1)} onContinue={onContinue} />;
}

export function LearningCardV3Panel({ payload, panel, onAdvance, onBack, onContinue, headingRef }: {
  payload: LearningCardPayloadV2; panel: Panel; onAdvance?: () => void; onBack?: () => void;
  onContinue?: () => void; headingRef?: Ref<HTMLHeadingElement>;
}) {
  return <Card className="learning-v3 min-w-0 break-words [overflow-wrap:anywhere]">
    <CardHeader className="p-4 pb-3">
      <CardDescription>Découverte · {panel} / 3</CardDescription>
      <CardTitle>{panel === 1
        ? <h1 ref={headingRef} tabIndex={-1} className="text-xl leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">{payload.title}</h1>
        : <h2 ref={headingRef} tabIndex={-1} className="text-xl leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">{panel === 2 ? "Comprendre" : "Retenir"}</h2>}
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4 px-4 pb-4">
      {panel === 1 && <>
        <section aria-label="L’essentiel" className="rounded-control bg-primary/5 p-3">
          <p className="whitespace-pre-line text-[15px] font-medium leading-6">{payload.coreIdea}</p>
        </section>
        <KnowledgeDiagramV1 title={payload.title} coreIdea={payload.coreIdea} diagram={payload.diagram} keyPoints={payload.keyPoints} />
      </>}
      {panel === 2 && <>
        <section aria-label="Points clés" className="grid gap-3 sm:grid-cols-2">
          {payload.keyPoints.map((point, index) => <div key={index} className="flex items-start gap-3 rounded-control border border-card-border bg-primary/5 p-3">
            <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-brand-link">{index + 1}</span>
            <p className="whitespace-pre-line text-[15px] leading-6">{point}</p>
          </div>)}
        </section>
        {payload.misconception && <section aria-label="À ne pas confondre" className="space-y-2 rounded-control border border-primary/20 p-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Lightbulb aria-hidden="true" className="size-4 text-brand-link" />À ne pas confondre</h3>
          <p className="whitespace-pre-line text-sm leading-6"><span className="font-medium">Idée reçue : </span>{payload.misconception.claim}</p>
          <p className="whitespace-pre-line text-sm leading-6"><span className="font-medium">Correction : </span>{payload.misconception.correction}</p>
        </section>}
      </>}
      {panel === 3 && <>
        <section aria-label="Pourquoi c'est important" className="space-y-2">
          <h3 className="text-sm font-semibold">Pourquoi c’est important</h3>
          <p className="whitespace-pre-line text-[15px] leading-6">{payload.whyItMatters}</p>
        </section>
        {payload.memoryHook?.trim() && <section aria-label="Mémo" className="space-y-2 rounded-[20px] border border-primary/20 bg-primary/5 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Bookmark aria-hidden="true" className="size-4 text-brand-link" />Mémo</h3>
          <p className="whitespace-pre-line text-[15px] font-medium leading-6">{payload.memoryHook}</p>
        </section>}
      </>}
      <details className="rounded-control border border-card-border px-3">
        <summary className="min-h-11 cursor-pointer rounded-control py-3 text-sm font-semibold text-brand-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">Approfondir</summary>
        <div className="space-y-4 pb-4 text-[15px] leading-6">
          <section aria-label="Explication complète"><h3 className="mb-2 text-sm font-semibold">Explication</h3><p className="whitespace-pre-line">{payload.explanation}</p></section>
          <section aria-label="Contexte complet"><h3 className="mb-2 text-sm font-semibold">Contexte</h3><p className="whitespace-pre-line">{payload.context}</p></section>
        </div>
      </details>
    </CardContent>
    <CardFooter className="flex-col gap-2 px-4 pb-4">
      <Button type="button" className="h-auto min-h-11 w-full whitespace-normal" onClick={panel === 3 ? onContinue : onAdvance}>
        {panel === 1 ? "Comprendre" : panel === 2 ? "Retenir" : "Passer à la compréhension"}<ArrowRight aria-hidden="true" />
      </Button>
      {panel > 1 && <Button type="button" variant="ghost" className="min-h-11" onClick={onBack}>Retour</Button>}
    </CardFooter>
  </Card>;
}
