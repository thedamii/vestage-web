# Vestage — Current Project Status

## Project

Next.js frontend for Vestage, connected to a headless WordPress backend.

## Current Development State

- Development takes place locally on VSCode.
- Local project: `~/Projects/vestage-web`.
- New pages and features are actively being developed.
- Local production builds have succeeded previously.
- The local production server is run using `PORT=3001 npm start`.

## Hosting

- Provider: Namecheap Stellar Plus.
- Preview URL: https://preview.vestagelimited.com
- Application root: `vestage-preview`.
- Node.js version: 26.13.1.
- Startup file: `server.js`.

## Deployment History

- A custom `server.js` was created to start Next.js using `process.env.PORT`.
- The application was configured in cPanel Setup Node.js App.
- Environment variables were configured through cPanel.
- Deployment ZIPs have been used to transfer local builds to the server.
- The application previously returned HTTP 503.



## Important Restrictions

- Do not modify the existing public production website.
- Work on `preview.vestagelimited.com` unless explicitly instructed otherwise.
- Do not delete cPanel environment variables.
- Do not expose secrets.
- Do not assume the hosting compatibility issue is resolved.

## Next Priorities

1. Verify the latest local project builds successfully.
2. Verify that the latest pages and features work.
3. Verify the preview deployment.
4. Continue development using the latest local code as the source of truth.