import { useId } from "react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";

// Interlocking abstract masses, not anatomical regions or a new progression model.
export const BRAIN_ZONES_V2 = {
  history: "M222 49 C202 21 174 22 155 38 C128 23 92 36 80 55 C55 62 48 89 58 112 C64 133 88 148 115 143 C138 147 158 128 169 112 C193 114 216 97 222 79 Z",
  geography: "M56 124 C32 138 26 172 39 190 C28 215 41 244 64 250 C87 265 116 251 127 233 C150 229 167 208 166 185 C158 158 138 148 118 152 C89 157 68 146 56 124 Z",
  economics: "M65 260 C45 279 62 314 87 320 C104 347 142 355 164 339 C184 344 206 327 217 306 C226 282 219 253 200 243 C185 231 169 226 149 238 C133 244 128 260 107 265 C90 271 79 266 65 260 Z",
  science: "M236 49 C256 21 284 23 303 38 C330 23 366 36 378 55 C403 63 411 88 401 112 C394 133 370 147 344 143 C321 147 301 128 290 112 C266 114 242 97 236 79 Z",
  "arts-culture": "M403 124 C427 138 433 172 420 190 C431 215 418 244 395 250 C372 265 343 251 332 233 C309 229 292 208 293 185 C301 158 321 148 341 152 C370 157 391 146 403 124 Z",
  "politics-institutions": "M394 260 C414 279 397 314 372 320 C355 347 317 355 295 339 C275 344 253 327 242 306 C233 282 240 253 259 243 C274 231 290 226 310 238 C326 244 331 260 352 265 C369 271 380 266 394 260 Z",
  sport: "M226 130 C210 143 184 143 180 166 C177 188 195 204 214 217 C225 231 223 255 222 281 C221 312 210 332 197 347 C183 367 195 386 215 380 C226 377 232 377 243 380 C263 386 276 367 262 347 C249 332 238 312 237 281 C236 255 234 231 245 217 C264 204 282 188 279 166 C275 143 249 143 233 130 Z",
} as const;

type Props = {
  domains: readonly BrainDomainPresentationV1[]; activeSlug: string | null;
  onPreview: (slug: string | null) => void; onSelect: (slug: string) => void;
};
export function BrainVisualV2({ domains, activeSlug, onPreview, onSelect }: Props) {
  const id = useId().replaceAll(":", "");
  return <div className="brain-visual-v2 flex min-w-0 items-center justify-center">
    <svg aria-hidden="true" focusable="false" viewBox="0 0 460 410" className="block w-full max-w-[310px] overflow-visible lg:max-w-[500px]">
      <defs>
        <filter id={`${id}-depth`} x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="8" floodColor="currentColor" floodOpacity="0.12" /></filter>
        {domains.map(domain => <radialGradient key={domain.slug} id={`${id}-${domain.slug}`} cx="38%" cy="28%" r="85%">
          <stop offset="0" stopColor={`var(${domain.colorToken})`} stopOpacity="1" />
          <stop offset="0.58" stopColor={`var(${domain.colorToken})`} stopOpacity="0.72" />
          <stop offset="1" stopColor={`var(${domain.colorToken})`} stopOpacity="0.38" />
        </radialGradient>)}
      </defs>
      {domains.map(domain => <path key={domain.slug} d={BRAIN_ZONES_V2[domain.slug as keyof typeof BRAIN_ZONES_V2]}
        data-zone={domain.slug} data-strength={domain.intensity} data-active={activeSlug === domain.slug} data-muted={Boolean(activeSlug && activeSlug !== domain.slug)}
        className="brain-mass-v2 cursor-pointer" fill={`url(#${id}-${domain.slug})`} stroke={`var(${domain.colorToken})`} strokeWidth="1.25"
        filter={`url(#${id}-depth)`} onPointerEnter={event => { if (event.pointerType === "mouse") onPreview(domain.slug); }}
        onClick={() => onSelect(domain.slug)} />)}
    </svg>
  </div>;
}
