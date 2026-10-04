"use client";

import { APP_NAME } from "@/lib/config/app-config";

import { useEffect, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const domains = [
  ["history", "Histoire"], ["geography", "Géographie"], ["science", "Sciences"],
  ["arts-culture", "Arts & Culture"], ["economics", "Économie"],
  ["politics-institutions", "Politique & Institutions"], ["sport", "Sport"],
] as const;
const intensities = [["low", "Faible"], ["developing", "En progression"], ["consolidated", "Consolidé"], ["mastered", "Maîtrisé"]] as const;
const domainStyle = (slug: string) => ({ "--domain-color": `var(--domain-${slug})` }) as CSSProperties;

export function DesignSystemPreview() {
  // Local preview only: no persistence, no global theme or product preference mutation.
  const [mode, setMode] = useState<"dark" | "light" | "system">("dark");
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const dark = mode === "dark" || (mode === "system" && systemDark);
  return <div className={dark ? "dark" : "foundation-preview-light"}>
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:py-12">
      <div className="mx-auto flex max-w-5xl min-w-0 flex-col gap-8">
        <header className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="foundation-small text-muted-foreground">Foundations V1 · 26A · Preview locale</p>
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-2 text-sm text-muted-foreground">Mode de la preview</legend>
              {(["dark", "light", "system"] as const).map(value => <Button key={value} type="button" size="sm" variant={mode === value ? "default" : "outline"} aria-pressed={mode === value} onClick={() => setMode(value)}>{value === "dark" ? "Dark" : value === "light" ? "Light" : "System"}</Button>)}
            </fieldset>
          </div>
          <div className="rounded-hero border border-card-border bg-card p-5 shadow-card sm:p-8">
            <div aria-label="Violet de marque" className="mb-6 h-3 w-16 rounded-pill bg-primary" />
            <p className="foundation-small mb-3 text-muted-foreground">PLAYFUL CULTURE · Nom de travail</p>
            <h1 className="foundation-display break-words">{APP_NAME}</h1>
            <p className="foundation-body mt-5 max-w-2xl">Ce n&apos;est pas un quiz où tu prouves ce que tu sais.<br />C&apos;est un jeu où tu construis ce que tu sais.</p>
            <p className="foundation-small mt-4 text-muted-foreground">Je visualise → je comprends → je joue → je progresse.</p>
          </div>
        </header>

        <section aria-labelledby="type-title" className="flex flex-col gap-5">
          <h2 id="type-title" className="foundation-h2">Typographie</h2>
          <div className="rounded-card border border-card-border bg-card p-5 sm:p-6">
            <dl className="space-y-6">
              {[
                ["Display", "foundation-display", "La curiosité se cultive."],
                ["H1", "foundation-h1", "Construis ce que tu sais."],
                ["H2", "foundation-h2", "Une découverte à la fois."],
                ["H3", "foundation-h3", "Comprendre avant de jouer."],
                ["Body", "foundation-body", "Des idées claires, des liens inattendus et le plaisir de comprendre le monde. Chaque découverte ouvre une nouvelle porte."],
                ["Small", "foundation-small", "Prends le temps de regarder. La suite commence par une question."],
              ].map(([label, className, content]) => <div key={label}><dt className="foundation-small mb-2 text-muted-foreground">{label} · Plus Jakarta Sans</dt><dd className={`${className} break-words`}>{content}</dd></div>)}
            </dl>
          </div>
        </section>

        <section aria-labelledby="surfaces-title" className="space-y-5">
          <h2 id="surfaces-title" className="foundation-h2">Surfaces</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["Background", "bg-background"], ["Background secondaire", "bg-background-secondary"], ["Surface / Card", "bg-card"], ["Surface élevée", "bg-elevated"]].map(([label, style]) => <div key={label} className={`${style} rounded-card border border-card-border p-5`}><p className="font-semibold">{label}</p><p className="foundation-small mt-2 text-muted-foreground">De l&apos;espace pour comprendre.</p></div>)}
          </div>
        </section>

        <section aria-labelledby="buttons-title" className="space-y-5">
          <h2 id="buttons-title" className="foundation-h2">Boutons</h2>
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button variant="destructive">Destructive</Button><Button disabled>Disabled</Button><Button variant="link">Link</Button>
          </div>
          <p className="foundation-small text-muted-foreground">Utilise Tab pour parcourir les contrôles et observer leur focus.</p>
        </section>

        <section aria-labelledby="inputs-title" className="space-y-5">
          <h2 id="inputs-title" className="foundation-h2">Inputs</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <div><label htmlFor="discovery" className="mb-2 block text-sm font-semibold">Une envie de découverte</label><Input id="discovery" placeholder="Les océans, par exemple" /></div>
            <div><label htmlFor="curiosity" className="mb-2 block text-sm font-semibold">À explorer au clavier</label><Input id="curiosity" placeholder="Qu’est-ce qui t’intrigue ?" /></div>
            <div><label htmlFor="unavailable" className="mb-2 block text-sm font-semibold">Indisponible</label><Input id="unavailable" disabled placeholder="Pour une prochaine fois" /></div>
          </div>
        </section>

        <section aria-labelledby="domains-title" className="space-y-5">
          <h2 id="domains-title" className="foundation-h2">Sept domaines, sept teintes</h2>
          <p className="foundation-body text-muted-foreground">La teinte identifie le domaine. Le violet accompagne la marque et l&apos;action.</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {domains.map(([slug, label]) => <li key={slug} className="rounded-card border border-card-border bg-card p-5" style={domainStyle(slug)}><div aria-hidden="true" className="mb-4 h-16 rounded-control" style={{ background: "var(--domain-color)" }} /><p className="font-semibold">{label}</p></li>)}
          </ul>
        </section>

        <section aria-labelledby="intensity-title" className="space-y-5">
          <h2 id="intensity-title" className="foundation-h2">Une teinte, quatre intensités</h2>
          <p className="foundation-body text-muted-foreground">Sciences · étude visuelle uniquement, sans score ni état métier.</p>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {intensities.map(([value, label]) => <li key={value} className="domain-intensity min-w-0 rounded-card border border-card-border bg-card p-5" data-intensity={value} style={domainStyle("science")}><div aria-hidden="true" className="domain-intensity-mark mb-4 h-16" /><p className="text-sm font-semibold">{label}</p></li>)}
          </ul>
        </section>

        <section aria-labelledby="cards-title" className="space-y-5">
          <h2 id="cards-title" className="foundation-h2">Cartes</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardHeader><CardTitle>Le plaisir de découvrir</CardTitle><CardDescription>Carte standard</CardDescription></CardHeader><CardContent className="foundation-body">Une idée claire, de l&apos;espace et une lecture confortable.</CardContent></Card>
            <Card className="bg-elevated shadow-elevated"><CardHeader><CardTitle>Un autre point de vue</CardTitle><CardDescription>Carte élevée</CardDescription></CardHeader><CardContent className="foundation-body">Une surface distincte pour donner du relief à la lecture.</CardContent></Card>
            <Card style={{ ...domainStyle("science"), background: "color-mix(in srgb, var(--domain-color) 10%, hsl(var(--card)))" }}><CardHeader><CardTitle>Observer le vivant</CardTitle><CardDescription>Petite surface Sciences</CardDescription></CardHeader><CardContent className="foundation-body">La couleur accompagne le contenu avec discrétion.</CardContent></Card>
          </div>
        </section>
        <footer className="foundation-small border-t pt-6 text-muted-foreground">Fondations uniquement. Logo, typographie manuscrite et illustrations différés.</footer>
      </div>
    </main>
  </div>;
}
