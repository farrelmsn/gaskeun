# Agent Coding Rules & Standards (Next.js App Router + shadcn/ui)

> **Author & Maintainer:** Aji Nur Aji  
> **Source:** [AjiNurAji/agent-skills](https://github.com/AjiNurAji/agent-skills)  
> **Standard:** Universal Agent Engineering Rules (Cursor, Windsurf, Claude Code, Cline, Copilot, Hermes)

## Core Stack
- **Framework**: Next.js 15+ (App Router), React 19
- **Language**: TypeScript 5+ (Strict mode, zero `any`)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui, Radix UI primitives
- **Icons**: lucide-react
- **Validation & Contracts**: Zod v3+
- **Data Layer**: Prisma / Drizzle ORM / Supabase (Type-safe, zero raw SQL injection)

---

## 1. Frontend Rules
1. **Component-Based Architecture**:
   - Write reusable, single-responsibility components under `src/components/`.
   - Strictly separate layers:
     - Primitives: `src/components/ui/` (unmodified shadcn/ui output).
     - Domain/Features: `src/components/features/[feature]/` (compound business components).
     - Shared/Common: `src/components/common/` (headers, footers, breadcrumbs, search bars).
     - Layouts: `src/components/layouts/` (responsive wrappers, shells, sidebars).
   - Default to React Server Components (RSC). Push `'use client'` strictly to leaf interactive nodes.

2. **Clean Code & Zero Hardcoded Sensitive Data**:
   - NEVER embed API keys, database credentials, JWT secrets, or internal URLs in client-facing components.
   - Client-accessible variables MUST be prefixed with `NEXT_PUBLIC_` and contain only public identifiers.
   - All sensitive computations and private keys remain strictly on the server (`src/server/` or Route Handlers).

3. **Strict TypeScript & Typing Discipline**:
   - Strict typing across all files: zero implicit or explicit `any`, zero `unknown` without type guards.
   - **Next.js 15+ Route & Page Typing**:
     - `params` and `searchParams` are Promises and must always be typed and awaited:
       ```typescript
       interface PageProps {
         params: Promise<{ id: string }>;
         searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
       }
       export default async function Page({ params, searchParams }: PageProps) {
         const { id } = await params;
         const query = await searchParams;
       }
       ```
   - **Component Props Typing**:
     - Explicitly define interfaces or use `React.ComponentPropsWithoutRef<T>` for HTML/primitive wrapping:
       ```typescript
       interface ButtonCardProps extends React.ComponentPropsWithoutRef<'div'> {
         title: string;
         isLoading?: boolean;
         onAction?: (id: string) => Promise<void>;
       }
       ```
   - Discriminated unions for async and UI state management (`status: 'idle' | 'loading' | 'success' | 'error'`).

4. **UI Components & Icons**:
   - Use `shadcn/ui` components configured via `components.json`.
   - Manage conditional class names exclusively via `cn()` (`clsx` + `tailwind-merge`).
   - Use `lucide-react` for all UI and navigation icons. Keep icon sizing standardized (`size-4`, `size-5`, `size-6`).

5. **Element & Result Description**:
   - Explicitly define and handle the rendered visual outcome, structural hierarchy, and state lifecycle:
     - Populated state (high-fidelity data layout).
     - Skeleton loading state (content-matched skeleton placeholders, zero jarring layout shifts).
     - Empty state (informative copy, illustrative icon, actionable CTA).
     - Error state (clear error banner, retry trigger).
     - Interaction states: hover, focus-visible ring, active, and disabled.

6. **Strict Multi-Device Responsiveness**:
   - Mobile-first CSS architecture tested across Mobile (<640px), Tablet (768px/md), and Desktop (1024px/lg+).
   - Zero horizontal overflow (`overflow-x-hidden` on roots, `overflow-x-auto` around data tables and code blocks).
   - Mobile touch targets must meet the minimum 44x44px standard. Navigation must collapse smoothly into a mobile sheet/drawer.

---

## 2. Backend & Server Rules
1. **Strict Layered Architecture**:
   - **Route Handlers (`src/app/api/`)**: Thin HTTP endpoints. Validate request payloads, delegate business logic to services, and return typed responses.
   - **Server Actions (`src/server/actions/`)**: Type-safe mutation handlers marked with `'use server'` for direct invocation from forms and client components.
   - **Service Layer (`src/server/services/`)**: Encapsulated business logic, external API integrations, and database operations.
   - **Schemas & Contracts (`src/server/schemas/` or `src/types/`)**: Shared Zod schemas and TypeScript interfaces.

2. **OOP & Modular Backend Design**:
   - Apply single-responsibility and dependency injection principles to service modules.
   - Centralize structured error handling. Throw typed errors or return discriminated action results:
     ```typescript
     export type ActionResponse<T> = 
       | { success: true; data: T; error?: never }
       | { success: false; error: string; issues?: z.ZodIssue[] };
     ```

3. **Input Validation & Zero SQL Injection**:
   - Every incoming request body, query parameter, and server action argument MUST be validated with Zod:
     ```typescript
     const payload = RequestSchema.parse(await request.json());
     ```
   - Access database tables strictly through typed ORMs (Prisma, Drizzle) or parameterized query clients.
   - **STRICTLY FORBIDDEN**: Raw string concatenation in queries (e.g. `query(`SELECT * FROM users WHERE id = ${id}`)`). Always eliminate SQL injection vectors.

---

## 3. Design Taste & Development Discipline
- Use `design-taste-frontend` / `taste-skill` for anti-slop art direction, researched design tokens, intentional typography, and balanced white space.
- Use `ponytail` for senior-level engineering efficiency: the smallest, cleanest working implementation without unnecessary boilerplate or over-engineering.
- Reference stack skill: `skills/frontend-nextjs/nextjs-approuter-shadcn/SKILL.md`.
