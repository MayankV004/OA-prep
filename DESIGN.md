# BigO — Design System Specification

> **Focus Route Reference**: [`app/(app)/dsa/DSAPageClient.tsx`](./app/%28app%29/dsa/DSAPageClient.tsx) & [`app/(auth)/`](./app/%28auth%29)  
> **Aesthetic Direction**: Executive Surface Glassmorphism with Monospace Technical Micro-Indicators  
> **Brand Accent**: Vibrant Emerald (`#059669`) with Semantic Emerald & Amber Progress States

---

## 1. Design Philosophy & Visual Language

The BigO interface uses clean translucent surfaces, high-contrast display headings, and dense progress readouts while avoiding generic card-inside-card clutter.

### Core Tenets
1. **Surface Depth & Specular Hairlines**: Pattern cards use `bg-card` / translucent surfaces paired with crisp `1px` borders (`border-border/80`), elevated hover shifts (`hover:shadow-lg hover:-translate-y-1`), and top gradient sheen highlights.
2. **Purpose-Driven Progress Indicators**: Pattern cards combine a top-right circular mastery ring (`CircularMasteryRing`) with a compact linear micro-bar above the single-line action footer.
3. **Predictable Pending States (Auth & Forms)**: Interactive auth and form CTAs use shared `Button` (`loading` / `loadingText`) and `AuthButtons.tsx` (`GoogleAuthButton`, `AuthSubmitButton`) with `aria-busy` spinners and mutual disabling during async transitions.

---

## 2. Design Tokens & Color Palette

### 2.1 Card Surfaces & Elevation
| Token Role | Implementation (`DSAPageClient.tsx`) | Usage |
| :--- | :--- | :--- |
| **Card Surface** | `bg-card` | Primary pattern card surface |
| **Card Border** | `border-border/80` | Default card boundaries |
| **Card Interactive Hover** | `hover:shadow-lg hover:-translate-y-1 hover:border-primary/40 dark:hover:border-emerald-500/40` | Pattern card hover feedback |
| **Top Specular Sheen** | `before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-500/25 before:to-transparent` | Top 1px specular sheen |
| **Sunken Pill Surface** | `bg-surface-sunken` | Complexity chips, unstarted status chip, progress bar track |
| **Toolbar Glass** | `bg-card/60 border-border/70 backdrop-blur-md shadow-xs` | Search and status filter strip |

### 2.2 Brand & Semantic State Palette
| State / Role | Background | Text Color | Border | Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Brand Primary (CTA)** | `bg-primary` (`#059669`) | `text-primary-foreground` | None | Primary action CTAs |
| **Primary Hover** | `hover:bg-primary-hover` (`#047857`) | `text-primary-foreground` | None | Active / hovered CTAs |
| **Mastered (`100%`)** | `bg-emerald-500/15` | `text-emerald-500 dark:text-emerald-400` | `border-emerald-500/30` | All problems solved in pattern |
| **In Progress (`1–99%`)** | `bg-amber-500/15` | `text-amber-500 dark:text-amber-400` | `border-amber-500/30` | Partially solved pattern |
| **Roadmap (`0%`)** | `bg-surface-sunken` | `text-muted-foreground` | `border-border/80` | Unstarted pattern |

---

## 3. Typography Hierarchy

| Element | Classes (`DSAPageClient.tsx`) | Sample Usage |
| :--- | :--- | :--- |
| **Page Title** | `text-4xl sm:text-5xl lg:text-6xl font-black font-display tracking-tight text-foreground leading-[1.08]` | `DSA Patterns` |
| **Heading Gradient Accent** | `bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-200 bg-clip-text text-transparent` | Highlighted display keyword |
| **Page Subtitle** | `text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed font-normal` | Concise intro summary |
| **Card Pattern Title** | `font-display text-xl font-bold tracking-tight text-foreground group-hover/card:text-primary transition-colors` | `Sliding Window`, `Two Pointers` |
| **Status Pill Label** | `text-[10px] font-mono font-bold uppercase tracking-wider` | `Mastered`, `In Progress`, `Roadmap` |
| **Variations & Solved Meta** | `text-xs font-medium text-foreground/80` | `9 variations • 4/42 solved` |
| **Complexity Chips** | `font-mono text-[11px] text-muted-foreground` | `Time: O(N)`, `Space: O(1)` |
| **Footer Ratio & CTA** | `text-xs font-mono` (ratio) + `text-xs font-bold` (`Continue` / `Practice` / `Review`) | `4 / 42 solved (10%)` |

---

## 4. Component Patterns

### 4.1 Pattern Card Anatomy (`app/(app)/dsa/DSAPageClient.tsx`)

The live Pattern Card omits multi-line card body descriptions (`cleanDesc`) in favor of compact scanning across `19` pattern cards:

```
┌─────────────────────────────────────────────────────────────┐
│  [STATUS CHIP]               [Circular Mastery Ring % / ✓]  │
│                                                             │
│  Pattern Title                                              │
│  [Layers] X variations  •  [Code2] Y/Z solved               │
│  [Time: ...]  [Space: ...]                                  │
│  ━━━━━━━━━━━━━━━░░░░░░░░░░░░░░░░░░░░░  (Micro progress bar) │
├─────────────────────────────────────────────────────────────┤
│  Y / Z solved (pct%)                  [Practice/Continue →] │
└─────────────────────────────────────────────────────────────┘
```

#### Exact Card JSX Structure (`DSAPageClient.tsx` lines 448–541)
```tsx
<div
  className={cn(
    'h-full flex flex-col justify-between p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden',
    'bg-card border-border/80 shadow-2xs',
    'hover:shadow-lg hover:-translate-y-1 hover:border-primary/40 dark:hover:border-emerald-500/40',
    'before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-500/25 before:to-transparent'
  )}
>
  <div className="space-y-3.5">
    {/* 1. Header Row: Monospace Status Chip + Circular Mastery Ring */}
    <div className="flex items-start justify-between gap-3">
      <span
        className={cn(
          'px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border shadow-2xs',
          isMastered
            ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30'
            : isInProgress
            ? 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30'
            : 'bg-surface-sunken text-muted-foreground border-border/80'
        )}
      >
        {isMastered ? 'Mastered' : isInProgress ? 'In Progress' : 'Roadmap'}
      </span>

      <CircularMasteryRing pct={pct} isMastered={isMastered} />
    </div>

    {/* 2. Title */}
    <div>
      <h3 className="font-display text-xl font-bold tracking-tight text-foreground group-hover/card:text-primary transition-colors">
        {pattern.title}
      </h3>
    </div>

    {/* 3. Variations & Tasks Meta Row */}
    <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-foreground/80 pt-0.5">
      <span className="flex items-center gap-1.5">
        <Layers className="size-3.5 text-primary" />
        <span>{variationsCount} variations</span>
      </span>
      <span className="text-muted-foreground/40">•</span>
      <span className="flex items-center gap-1.5">
        <Code2 className="size-3.5 text-muted-foreground" />
        <strong className="text-foreground">{stat.completed}</strong>/{stat.total} solved
      </span>
    </div>

    {/* 4. Complexity Badges */}
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {pattern.timeComplexity && (
        <span className="px-2.5 py-0.5 rounded-lg bg-surface-sunken border border-border/80 font-mono text-[11px] text-muted-foreground">
          Time: {pattern.timeComplexity}
        </span>
      )}
      {pattern.spaceComplexity && (
        <span className="px-2.5 py-0.5 rounded-lg bg-surface-sunken border border-border/80 font-mono text-[11px] text-muted-foreground">
          Space: {pattern.spaceComplexity}
        </span>
      )}
    </div>

    {/* 5. Micro Progress Bar */}
    <div className="pt-1.5">
      <div className="h-1.5 w-full rounded-full bg-surface-sunken overflow-hidden border border-border/40">
        <div
          style={{ width: `${pct}%` }}
          className={cn(
            'h-full rounded-full transition-all duration-500',
            isMastered
              ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
              : 'bg-primary'
          )}
        />
      </div>
    </div>
  </div>

  {/* 6. Footer Action Row */}
  <div className="pt-4 mt-4 border-t border-border/60 flex items-center justify-between gap-3">
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
      <span className="font-bold text-foreground">{stat.completed}</span>
      <span>/</span>
      <span>{stat.total} solved</span>
      <span className="text-muted-foreground/50">({pct}%)</span>
    </div>

    <div className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground group-hover/card:bg-primary-hover active:scale-95 transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer shrink-0">
      <span>{isMastered ? 'Review' : isInProgress ? 'Continue' : 'Practice'}</span>
      <ArrowRight className="size-3 group-hover/card:translate-x-0.5 transition-transform" />
    </div>
  </div>
</div>
```

### 4.2 Auth Action Buttons & Loading States (`components/auth/AuthButtons.tsx` & `components/ui/button.tsx`)
- `Button` supports `loading?: boolean` and `loadingText?: string`, exposing `aria-busy={loading || undefined}` and disabling interaction while spinning (`Loader2`).
- `GoogleAuthButton` and `AuthSubmitButton` keep labels predictable across Sign In (`Signing in...`), Sign Up (`Creating account...`), Verify Email (`Verifying...`), and Invite Accept flows while preventing overlapping OAuth/email requests.

---

## 5. Responsive Grid & Skeleton Synchronization

1. **Pattern Card Grid (`DSAPageClient.tsx`)**:
   - Mobile (`< 640px`): `grid-cols-1`
   - Tablet (`sm` / `lg`): `sm:grid-cols-2 lg:grid-cols-2`
   - Desktop (`xl`): `xl:grid-cols-3`
   - Gap: `gap-5`
2. **Skeleton Parity Note**:
   - `app/(app)/dsa/loading.tsx` mirrors the header, toolbar, and card grid structure (`grid gap-6` and `rounded-[28px] sm:rounded-3xl` currently on skeleton cards vs `gap-5` and `rounded-2xl` in `DSAPageClient.tsx`; future skeleton updates should align radii and gap sizes).
