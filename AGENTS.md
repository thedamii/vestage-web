<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.


# Vestage Website — Project Context

## Project Overview

Vestage is a Next.js website using WordPress as a headless CMS with Advanced Custom Fields (ACF).

## Technology Stack

- Next.js 16.5.1
- React 19.3.1
- TypeScript
- Tailwind CSS 4
- WordPress REST API
- Advanced Custom Fields (ACF)
- Node.js 26.13.1
- npm 11.20.0

## Development Environment

- IDE: VSCode
- Project directory: `~/Projects/vestage-web`.
- Next.js App Router.
- Environment variables are stored locally in `.env.local`.

Never expose, commit, or overwrite secrets.

## Important Project Files

- `src/app/` — application routes and pages.
- `public/` — static assets.
- `wordpress/` — WordPress content and ACF exports.
- `server.js` — custom production server.
- `next.config.mjs` — Next.js configuration.

Inspect the actual repository before assuming additional structure.

## Hosting and Deployment

- Hosting: Namecheap Stellar Plus shared hosting.
- Preview URL: https://preview.vestagelimited.com
- Application root: `vestage-preview`.
- Node.js version: 26.13.1.
- Startup file: `server.js`.

The preview deployment is separate from the existing public production website.

Do not modify the public production website without explicit permission.

## Development Instructions

- Inspect existing implementations before changing code.
- Preserve existing architecture and functionality.
- Avoid unnecessary rewrites.
- Consult the installed Next.js documentation before implementing Next.js features.
- Do not invent WordPress endpoints, ACF field names or API responses.
- Explain significant changes and identify affected files.
- Test relevant functionality and production builds.
- Never expose credentials or environment variables.

## Project Status and Development Context

### Current State

The Vestage website is an actively developed project that is substantially built.

Most of the planned website pages, layouts, components and functionality have already been implemented. The majority of the earlier development issues have also been resolved.

The project is not a fresh build, redesign exercise or incomplete starter template.

The main outstanding development task is the Blog page, which was not completed because the previous Codex development session ran out of usage credits midway through implementation.

The existing implementation should be treated as the source of truth.

### Primary Development Objective

Continue development from the existing codebase while preserving everything that has already been built.

The immediate objective is to understand the existing implementation, complete the unfinished Blog page and make subsequent changes without disrupting established pages, components, layouts, functionality, visual identity or content.

### Critical Design and Implementation Preservation Rules

These rules are particularly important:

1. **Preserve the existing design system.** Do not introduce a new visual direction, redesign existing pages or independently reinterpret the established aesthetic.

2. **Preserve existing page structures.** Do not reorganise sections, change established layouts, replace components or restructure pages unless explicitly requested.

3. **Preserve existing content.** Do not rewrite, remove, shorten, replace or invent website copy, headings, descriptions, property information or other content.

4. **Preserve existing components.** Before creating a new component, inspect the existing codebase for reusable components and established implementation patterns.

5. **Preserve functionality.** Do not remove or simplify existing interactions, animations, responsive behaviour, navigation, forms, data integrations or other implemented features.

6. **Avoid unnecessary refactoring.** Do not rewrite working code merely to make it cleaner, more modern or more consistent with personal preferences.

7. **Keep changes targeted.** When asked to modify a particular page or component, limit changes to the relevant implementation and its necessary dependencies.

8. **Maintain visual consistency.** New pages and features must follow the existing typography, spacing, colours, imagery, animation patterns, responsive behaviour and component conventions.

9. **Do not assume missing functionality.** Inspect the actual code and existing implementation before deciding something needs to be built or changed.

10. **Ask before making substantial structural or design changes.** If a requested change appears to require modifying established architecture or existing page structures, explain the implications and obtain approval first.

### Blog Page — Outstanding Work

The Blog page is the primary unfinished area.

Previous development was interrupted by exhausted Codex usage credits.

Before continuing:

- Inspect the existing Blog page implementation.
- Identify completed and incomplete sections.
- Inspect existing components, layouts, styles and relevant assets.
- Review how other pages handle navigation, content, responsive layouts and shared components.
- Identify any existing WordPress integration or blog-related data structures.
- Continue from the existing implementation rather than starting over.

The Blog page should feel like a natural extension of the existing Vestage website, not a separately designed website.

### Required Approach Before Making Changes

At the beginning of a new development session:

1. Read this `AGENTS.md` file and the project documentation.
2. Inspect the repository structure.
3. Review the Git history and current working-tree changes.
4. Examine the existing pages and shared components.
5. Establish what has already been completed.
6. Identify the specific unfinished work.

Do not begin by redesigning, restructuring or replacing existing implementations.

### Definition of Successful Development

A successful change is one that implements the requested functionality while preserving the established design, content, structure and behaviour of everything else.

The priority is continuity, consistency and careful extension of the existing website — not unnecessary reinvention.


<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
