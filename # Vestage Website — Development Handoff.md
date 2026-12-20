# Vestage Website — Development Handoff

You are taking over an existing, actively developed website project called Vestage.

Your job is to continue development from the existing codebase, not rebuild the project or start from scratch.

## 1. Project Overview

Vestage is a Next.js website with a headless WordPress backend.

The project is located at:

`~/Projects/vestage-web`

The website has been developed locally and is hosted on Namecheap Stellar Plus shared hosting.

The preview website is:

https://preview.vestagelimited.com

The existing public production website must remain untouched unless I explicitly instruct otherwise.

## 2. Technology Stack

- Next.js 16.5.1
- React 19.3.1
- TypeScript
- Tailwind CSS 4
- WordPress headless CMS
- Advanced Custom Fields (ACF)
- PHP, HTML, CSS and JavaScript where applicable

Development environment:

- VSCode
- Node.js 26.13.1
- npm 11.20.0
- Next.js App Router

## 3. Hosting and Deployment

Hosting provider: Namecheap Stellar Plus.

The preview application is configured in cPanel using Setup Node.js App.

Application root: `vestage-preview`

Node.js version: 26.13.1

Startup file: `server.js`

The application uses a custom Node.js server that listens on `process.env.PORT`.

Deployment is performed by:

1. Building locally with `npm run build`.
2. Testing locally with `PORT=3001 npm start`.
3. Creating a deployment ZIP.
4. Uploading and extracting it into the preview application directory.
5. Installing dependencies if necessary.
6. Restarting the Node.js application through cPanel.

The deployment archive excludes `.env.local` and `node_modules`, and includes the `.next` production build.

## 4. Important Development Rules

- Inspect the existing codebase before making changes.
- Read `AGENTS.md`, `README.md` and `docs/PROJECT-STATUS.md`.
- Understand the existing architecture and component structure.
- Preserve existing functionality and visual design.
- Do not unnecessarily rewrite working code.
- Do not invent WordPress endpoints, ACF field names or API responses.
- Do not expose environment variables, credentials or API secrets.
- Do not modify the public production website.
- Do not change hosting settings without explaining the implications.

## 6. First Task — Understand the Current Project

Before writing or changing any code:

1. Inspect the project structure.
2. Examine `package.json` and `next.config.mjs`.
3. Inspect the App Router structure under `src/app/`.
4. Examine the WordPress integration and relevant ACF data.
5. Review the Git history and current working-tree changes.
6. Identify the pages, components and features that currently exist.
7. Identify unfinished work, broken functionality and deployment concerns.

Pay particular attention to changes that have already been made locally but may not yet be deployed.

## 7. How to Work With Me

I am a software engineer and web developer, but I prefer precise explanations of implementation decisions.

When making changes:

- Explain what you intend to change.
- Identify the affected files.
- Preserve the existing architecture.
- Test your changes.
- Explain any errors and how to resolve them.

Do not assume that an earlier deployment problem is still present without checking the latest logs.

## Immediate Instruction

Start by inspecting the repository and its documentation.

Give me a concise technical assessment of the current project, its architecture, existing features, working state and outstanding issues.

Do not make code changes until you have completed this assessment and explained what you found.



I am transferring an existing, substantially developed website project to this Codex account because my previous account exhausted its usage credits.

This is not a request to rebuild the website.

Most of the pages, design structures, components, content and functionality have already been implemented. The main unfinished area is the Blog page, whose development was interrupted when the previous Codex session ran out of credits.

Your first responsibility is to understand and preserve the existing work.

Please thoroughly inspect the repository, including the existing pages, components, styles, assets, WordPress integrations and Git history.

Pay particular attention to the existing design language and implementation patterns.

I do not want you to:
- Redesign existing pages.
- Change established layouts or section structures.
- Rewrite existing website content.
- Replace working components unnecessarily.
- Introduce a different visual direction.
- Refactor working implementations without a clear reason.

I want you to understand how the website has been built so that you can make future changes without disturbing what already exists.

Start with a technical and visual assessment of the project. Identify what is already implemented, what remains unfinished and how the Blog page fits into the existing architecture.

Do not modify any code until you have completed that assessment and reported your findings.

The existing codebase is the source of truth. Preserve it and build upon it.