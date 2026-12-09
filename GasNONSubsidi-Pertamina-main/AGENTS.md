<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Universal Agent Rules: Next.js App Router, shadcn/ui & API Architecture

**Author:** Aji Nur Aji  
**Target:** All AI Coding Agents (Hermes, Claude Code, Cursor, Windsurf, Cline, Copilot, Codex)
**Repository Configuration:** Strictly `.agents/rules/` and `.agents/skills/`.

---

## 1. Structural Folder Architecture

Organize the repository with strict separation between routing, UI presentation, and backend execution:

```text
src/
├── app/                          # Routing & HTTP Endpoints ONLY
│   ├── (auth)/                   # Grouped auth routes
│   ├── (dashboard)/              # Grouped app/dashboard routes
│   ├── api/                      # REST API Route Handlers (app/api/.../route.ts)
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Root landing page
├── components/                   # Presentation Layer
│   ├── ui/                       # Unmodified shadcn/ui primitives (button, dialog, etc.)
│   ├── common/                   # Shared shell components (header, footer, nav)
│   └── features/                 # Domain-specific components
├── server/                       # Backend Business Logic (Never import into client!)
│   ├── actions/                  # Next.js Server Actions ('use server')
│   ├── services/                 # Database queries, ORM calls, and business logic
│   └── schemas/                  # Zod validation schemas (shared client & server)
├── lib/                          # Shared utilities
│   ├── utils.ts                  # cn() Tailwind helper
│   └── db.ts                     # Database client instance
└── types/                        # TypeScript ambient definitions and contracts
    ├── api.ts                    # ApiResponse<T> and ActionResponse<T>
    └── index.ts                  # Domain models
```

---

## 2. Active Skills in `.agents/skills/`
- `shadcn`: Official shadcn/ui component generator & registry manager (`npx skills add shadcn-ui/ui@shadcn`).
- `nextjs-approuter-shadcn`: Strict TypeScript typing, Next.js App Router component guidelines.
- `ponytail` & ponytail family (`ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-review`): Lazy senior dev discipline.
- `taste-skill` & `design-taste-frontend`: Anti-slop frontend taste skill and art direction.

---

## 3. Strict TypeScript Typing Rules

### A. Next.js 15+ Page & Layout Props
`params` and `searchParams` are asynchronous Promises. Always type and `await` them:

```tsx
interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function DetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { filter } = await searchParams;
}
```

### B. REST Route Handlers (`app/api/**/route.ts`)
Explicitly type the incoming `NextRequest`, the route `context`, and the returned `NextResponse<ApiResponse<T>>`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import type { ApiResponse } from '@/types/api';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<{ id: string; name: string }>>> {
  const { id } = await context.params;
  return NextResponse.json({ success: true, data: { id, name: 'Item' } });
}
```

### C. Server Actions (`'use server'`)
Every Server Action must validate inputs with Zod schemas and return a typed `ActionResponse<T>` union:

```typescript
'use server';

import { z } from 'zod';
import type { ActionResponse } from '@/types/api';

const Schema = z.object({ name: z.string().min(1) });
type Input = z.infer<typeof Schema>;

export async function createItemAction(input: Input): Promise<ActionResponse<{ id: string }>> {
  const parsed = Schema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Validation failed',
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  return { success: true, data: { id: 'generated-id' } };
}
```

---

## 4. Universal Response Type Contracts

```typescript
// src/types/api.ts
export type ApiResponse<T> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
```
