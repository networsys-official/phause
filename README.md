This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Start the local PostgreSQL database and apply its migrations before starting the development server:

```bash
docker compose up -d db
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

The database is available at `localhost:5432` for local development. Docker Compose publishes it only on the local machine.

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Git hooks

This repository uses `.githooks/pre-commit`. Enable the hook with:

```bash
git config core.hooksPath .githooks
```

Before a commit containing code changes, the hook runs `npm run typecheck`. Documentation-only commits are skipped.
## Environment configuration

This repository uses only the root `.env` file. Do not create `.env.local`, `.env.production`, or any other duplicate environment file. Compose, Next.js, CI, and deployment read configuration from `.env`.

Token-based training links load and submit completions through the training API. Set
`TRAINING_API_BASE_URL` in the root `.env` when the API host differs from the default
`https://phishingsimulation.webandappdevelopmenttech.com/api`.

## Organization tenant subdomains

Organization registration lets a user optionally choose a tenant subdomain. If
they enter one, signup redirects to that workspace URL. If they leave the field
blank, they stay on the main Phause domain; the backend may still generate an
organization-name subdomain internally. Set `NEXT_PUBLIC_TENANT_BASE_DOMAIN` to the
main frontend domain (for example, `phause.webandappdevelopmenttech.com`) in the
root `.env` and Vercel project environment. Configure the backend's
`TENANT_BASE_DOMAIN` to the same domain. To use tenant subdomains, use a custom
domain whose DNS you control, add its wildcard (for example,
`*.phause.webandappdevelopmenttech.com`) to the Vercel project, then add the DNS
records Vercel requests. Do not assume the auto-generated `*.vercel.app` project
address supports wildcard domains.

