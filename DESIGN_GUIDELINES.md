# KodNest Premium Build System
## Design Guidelines

---

## Design Philosophy

This is not a student project. This is a serious B2C product company design system.

**Core Principles:**
- **Calm** — No visual noise, no competing elements, intentional whitespace
- **Intentional** — Every choice has a reason, nothing arbitrary
- **Coherent** — One mind designed it, consistent patterns throughout
- **Confident** — Clear hierarchy, generous spacing, no apologies

**What We Avoid:**
- No gradients
- No glassmorphism
- No neon colors
- No animation noise
- No flashy, loud, playful, or hackathon-style elements

---

## Color System

Maximum 4 colors across entire system.

### Primary Colors
```css
--color-background: #F7F6F3  /* Off-white background */
--color-text-primary: #111111 /* Primary text */
--color-accent: #8B0000       /* Deep red accent */
```

### Semantic Colors
```css
--color-success: #2D5016      /* Muted green */
--color-warning: #8B6914      /* Muted amber */
```

### Usage Rules
- Use background color for all page backgrounds
- Primary text for all body copy and headings
- Accent color ONLY for primary actions and critical highlights
- Success/warning for semantic feedback only
- Never introduce additional colors

---

## Typography

### Font Families
- **Headings:** Crimson Pro (serif) — Large, confident, generous spacing
- **Body:** Inter (sans-serif) — Clean, 16–18px, line-height 1.6–1.8

### Font Sizes
```css
--text-xs: 14px
--text-sm: 16px
--text-base: 18px
--text-lg: 24px
--text-xl: 32px
--text-2xl: 48px
--text-3xl: 64px
```

### Rules
- No decorative fonts
- No random sizes outside the scale
- Body text maximum width: 720px for comfortable reading
- Headings use serif, body uses sans-serif
- Line height: 1.6–1.8 for body, 1.2 for headings

---

## Spacing System

Consistent scale only. Never use random spacing like 13px, 27px, etc.

```css
--space-1: 8px
--space-2: 16px
--space-3: 24px
--space-4: 40px
--space-5: 64px
```

**Whitespace is part of design.** Use generous spacing to create calm, confident layouts.

---

## Global Layout Structure

Every page must follow this structure:

```
[Top Bar]
    ↓
[Context Header]
    ↓
[Primary Workspace + Secondary Panel]
    ↓
[Proof Footer]
```

### Top Bar
- **Left:** Project name
- **Center:** Progress indicator (Step X / Y)
- **Right:** Status badge (Not Started / In Progress / Shipped)
- Background: white, 1px border bottom

### Context Header
- Large serif headline (h1 or h2)
- 1-line subtext explaining purpose
- No hype language, clear and direct
- Generous padding (space-5 top, space-4 bottom)

### Primary Workspace (70% width)
- Where main product interaction happens
- Clean cards with predictable components
- No crowding, generous spacing between elements
- Use kn-card component for content blocks

### Secondary Panel (30% width)
- Step explanation (short and clear)
- Copyable prompt box
- Action buttons: Copy, Build in Lovable, It Worked, Error, Add Screenshot
- Calm styling, sticky positioning

### Proof Footer (Persistent Bottom Section)
- Checklist style: □ UI Built □ Logic Working □ Test Passed □ Deployed
- Each checkbox requires user proof input
- Always visible at bottom of page
- Background: white, 1px border top

---

## Component Rules

### Buttons
- **Primary:** Solid deep red background (`kn-btn--primary`)
- **Secondary:** Outlined with border (`kn-btn--secondary`)
- Same hover effect everywhere: 180ms ease-in-out, opacity 0.85
- Same border radius everywhere: 4px
- Disabled state: 40% opacity

### Inputs
- Clean borders, no heavy shadows
- Clear focus state: accent color border
- Consistent padding: space-2
- Border radius: 4px
- Placeholder text: muted color

### Cards
- Subtle border (1px solid)
- No drop shadows
- Balanced padding (space-3)
- Background: white
- Hover: border color darkens slightly

### Badges
- Small, outlined style
- Border matches semantic color
- Minimal padding (4px horizontal, space-1 vertical)
- No background fill

---

## Interaction Rules

### Transitions
- Duration: 150–200ms (use 180ms as default)
- Timing: ease-in-out
- No bounce, no parallax, no complex animations
- Apply to: opacity, border-color, transform (subtle only)

### Hover States
- Buttons: opacity 0.85
- Cards: border color darkens
- Links: opacity 0.7
- Never use scale transforms or dramatic effects

---

## Error & Empty States

### Error States
- Explain what went wrong
- Provide how to fix it
- Never blame the user
- Use calm, helpful language
- Component: `kn-error-state`

**Example:**
```
Title: "Connection failed"
Message: "We couldn't connect to the server. This might be a temporary network issue."
Solution: "Check your internet connection and try again. If the problem persists, contact support."
```

### Empty States
- Provide next action
- Never feel dead or abandoned
- Clear call-to-action button
- Component: `kn-empty-state`

**Example:**
```
Title: "No items yet"
Message: "Get started by creating your first item. It only takes a moment."
Action: [Create First Item] button
```

---

## CSS Class Naming Convention

All classes use `kn-` prefix (KodNest).

### Pattern
```
kn-[component]
kn-[component]__[element]
kn-[component]--[modifier]
```

### Examples
```css
.kn-card
.kn-card__title
.kn-card__body
.kn-btn--primary
.kn-btn--secondary
```

---

## File Structure

```
design-system.css    — Core tokens, typography, spacing, base styles
layout.css           — Global layout structure (topbar, header, workspace, panel, footer)
components.css       — All reusable components (buttons, cards, forms, etc.)
```

### Import Order
```html
<link rel="stylesheet" href="design-system.css">
<link rel="stylesheet" href="layout.css">
<link rel="stylesheet" href="components.css">
```

---

## Usage Examples

### Basic Page Structure
```html
<div class="kn-container">
  <div class="kn-topbar">
    <div class="kn-topbar__project">Project Name</div>
    <div class="kn-topbar__progress">Step 1 / 5</div>
    <div class="kn-topbar__status kn-topbar__status--in-progress">In Progress</div>
  </div>
  
  <div class="kn-context-header">
    <h1 class="kn-context-header__title">Page Title</h1>
    <p class="kn-context-header__subtitle">Clear, one-line description</p>
  </div>
  
  <div class="kn-main">
    <div class="kn-workspace">
      <!-- Main content here -->
    </div>
    <div class="kn-panel">
      <!-- Secondary panel here -->
    </div>
  </div>
  
  <div class="kn-proof-footer">
    <!-- Proof checklist here -->
  </div>
</div>
```

### Card with Content
```html
<div class="kn-card">
  <div class="kn-card__header">
    <h2 class="kn-card__title">Card Title</h2>
    <p class="kn-card__subtitle">Optional subtitle</p>
  </div>
  <div class="kn-card__body">
    <p>Card content goes here</p>
  </div>
</div>
```

### Form Elements
```html
<div class="kn-form-group">
  <label class="kn-label">Input Label</label>
  <input type="text" class="kn-input" placeholder="Enter text">
  <div class="kn-form-hint">Helpful hint text</div>
</div>
```

### Buttons
```html
<button class="kn-btn kn-btn--primary">Primary Action</button>
<button class="kn-btn kn-btn--secondary">Secondary Action</button>
<button class="kn-btn kn-btn--success">Success Action</button>
```

---

## Design Checklist

Before shipping any page, verify:

- [ ] Uses only approved colors from the color system
- [ ] All spacing uses the spacing scale (no random values)
- [ ] Typography follows the type scale
- [ ] Layout follows the global structure
- [ ] Components use consistent styling
- [ ] Transitions are 150–200ms, ease-in-out
- [ ] Error states are helpful and clear
- [ ] Empty states provide next action
- [ ] No gradients, glassmorphism, or neon colors
- [ ] Design feels calm, intentional, and coherent

---

## Principles in Practice

### ✅ Good Examples
- Generous whitespace between sections
- Clear visual hierarchy with serif headings
- Consistent button styling throughout
- Helpful error messages with solutions
- Clean, minimal card designs

### ❌ Bad Examples
- Random spacing values (13px, 27px)
- Multiple button styles on same page
- Gradient backgrounds
- Vague error messages ("Something went wrong")
- Cluttered layouts with no breathing room

---

**Remember:** Everything must feel like one mind designed it. No visual drift. Calm, intentional, coherent, confident.
