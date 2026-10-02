import type { CSSProperties } from "react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";

// Abstract geometry only: no anatomical claim, no rating or mastery calculation.
export const BRAIN_ZONES_V1 = {
  history: "M145 30 C116 16 77 28 66 57 C58 78 71 94 94 95 C118 96 143 78 145 57 Z",
  geography: "M61 64 C32 69 19 97 27 123 C33 142 52 150 70 139 C85 130 96 111 93 101 C69 102 55 86 61 64 Z",
  science: "M29 146 C17 171 37 203 62 211 C89 220 111 200 111 182 C110 155 94 141 75 148 C58 158 43 156 29 146 Z",
  "arts-culture": "M145 76 C126 100 104 101 101 122 C101 140 121 154 124 179 C128 200 137 209 147 205 Z",
  economics: "M157 30 C184 17 221 31 232 58 C247 91 227 106 206 103 C181 101 159 76 157 56 Z",
  "politics-institutions": "M238 67 C270 73 284 104 273 131 C265 152 240 158 225 144 C207 129 202 120 211 112 C237 112 250 91 238 67 Z",
  sport: "M160 86 C176 111 190 113 196 133 C207 156 221 161 239 160 C263 157 277 178 262 199 C245 223 216 230 192 218 C169 207 158 195 159 169 Z",
} as const;

export function BrainVisualV1({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <figure className="rounded-card border border-card-border bg-card p-4">
    <svg viewBox="0 0 300 250" aria-hidden="true" focusable="false" className="mx-auto block w-full max-w-[280px] sm:max-w-[300px]">
      {domains.map(domain => {
        const geometry = BRAIN_ZONES_V1[domain.slug as keyof typeof BRAIN_ZONES_V1];
        return geometry ? <path key={domain.slug} d={geometry} className="brain-zone-v1" data-strength={domain.intensity}
          style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties} /> : null;
      })}
    </svg>
    <figcaption className="text-center text-xs leading-5 text-muted-foreground">La teinte indique le domaine. L’intensité reflète les connaissances rencontrées, décrites ci-dessous.</figcaption>
  </figure>;
}
