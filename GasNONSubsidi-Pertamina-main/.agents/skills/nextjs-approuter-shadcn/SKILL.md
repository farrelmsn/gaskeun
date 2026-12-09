---
name: nextjs-approuter-shadcn
author: Aji Nur Aji
description: Strict TypeScript typing, component-based shadcn/ui architecture, and structural folder layout for Next.js App Router front & backend API. Compatible with all AI agents.
---

# Next.js App Router + shadcn/ui + Full-Stack API Architecture

**Author:** Aji Nur Aji  
**Target:** Universal (Hermes Agent, Claude Code, Cursor, Windsurf, Cline, Copilot, Codex)

## Overview

This skill guides AI agents in scaffolding, writing, and refactoring full-stack Next.js applications using the App Router, strict TypeScript typing, component-based shadcn/ui presentation, and isolated backend services.

---

## 1. Directory Structure

```text
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Grouped auth routes (login, register)
│   ├── (dashboard)/              # Grouped application routes
│   │   ├── layout.tsx
│   │   └── items/
│   │       ├── page.tsx
│   │       └── [id]/page.tsx
│   ├── api/                      # REST API Route Handlers
│   │   └── items/
│   │       ├── route.ts          # GET (list), POST (create)
│   │       └── [id]/route.ts      # GET (detail), PUT/PATCH, DELETE
│   ├── layout.tsx                # Root HTML layout
│   └── page.tsx                  # Landing page
├── components/                   # Presentation Layer
│   ├── ui/                       # Stock shadcn/ui primitives (button, dialog, input)
│   ├── common/                   # Shared UI shell (navbar, footer, theme-toggle)
│   └── features/                 # Domain feature widgets (items-table, item-card)
├── server/                       # Backend Isolation (never import into client)
│   ├── actions/                  # Server Actions ('use server')
│   ├── services/                 # Business logic, ORM/DB queries
│   └── schemas/                  # Zod validation schemas
├── lib/                          # Shared utilities
│   ├── utils.ts                  # cn() Tailwind utility
│   └── db.ts                     # Database connection
└── types/                        # TypeScript type contracts
    ├── api.ts                    # ApiResponse<T> and ActionResponse<T>
    └── index.ts                  # Domain models
```

---

## 2. Typing Patterns & Contracts

### A. Async Page Props (Next.js 15+)
```tsx
interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ItemPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  return <div data-id={id} data-tab={tab ?? 'overview'} />;
}
```

### B. Standard API Response Envelope
```typescript
// src/types/api.ts
export type ApiResponse<T> = 
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
```

### C. Typed Route Handler
```typescript
// src/app/api/items/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getItemById } from '@/server/services/item-service';
import type { ApiResponse } from '@/types/api';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<{ id: string; name: string }>>> {
  const { id } = await context.params;
  const item = await getItemById(id);

  if (!item) {
    return NextResponse.json(
      { success: false, error: 'Item not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: item });
}
```

### D. Typed Server Action with Zod Validation
```typescript
// src/server/actions/item-actions.ts
'use server';

import { z } from 'zod';
import type { ActionResponse } from '@/types/api';
import { createItem } from '@/server/services/item-service';

export const CreateItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().optional(),
});

export type CreateItemInput = z.infer<typeof CreateItemSchema>;

export async function createItemAction(
  rawInput: CreateItemInput
): Promise<ActionResponse<{ id: string }>> {
  const parsed = CreateItemSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Invalid input',
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const created = await createItem(parsed.data);
    return { success: true, data: { id: created.id } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Database operation failed';
    return { success: false, error: message };
  }
}
```

---

## 3. shadcn/ui Component Discipline

1. **Keep `components/ui/` Pristine:** Treat `components/ui/` as vendored code managed by `npx shadcn@latest add <component>`.
2. **Feature Components Wrap UI Primitives:** Create composite feature components inside `components/features/<domain>/`.
3. **Typing Props with Extension:**
```tsx
import * as React from 'react';
import { Button } from '@/components/ui/button';

interface SubmitButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  pending?: boolean;
}

export function SubmitButton({ pending, children, ...props }: SubmitButtonProps) {
  return (
    <Button disabled={pending} {...props}>
      {pending ? 'Processing...' : children}
    </Button>
  );
}
```

---

## 4. Verification & QA Checklist

1. **Type Checking:** Run `tsc --noEmit` or `pnpm build` to verify Promise unwrapping on `params`.
2. **Boundary Safety:** Ensure no client components directly import from `@/server/services` or `@/lib/db`.
3. **Runtime Validation:** Ensure every API endpoint and Server Action parses payloads through Zod before mutation.
