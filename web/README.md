This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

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

## OVH VPS deployment

The production deployment uses Docker Compose, Nginx, Certbot, and SQLite. In OVH Zone DNS, point the apex (`@`, or a blank subdomain) with an `A` record to the VPS IPv4, `51.79.242.220`, and point `www` with a `CNAME` to `starnomina.com`. Remove conflicting `A`/`AAAA` records but preserve mail-related `MX`/`TXT` records. Complete any pending OVH contact correction and allow DNS to propagate before requesting certificates.

1. Run `deploy.sh` on the VPS. On its first run it checks out the project, creates `web/.env` with owner-only permissions, then stops so you can configure it.
2. Edit `/opt/starnomina/web/.env` with `sudoedit`. Replace every `CHANGE_ME` value with production credentials, including Stripe, SMTP, the admin password, and a Base32 `ADMIN_TOTP_SECRET`. Generate independent random values for `NEXTAUTH_SECRET`, `ADMIN_SESSION_SECRET`, and `CRON_SECRET` (for example, `openssl rand -hex 32`).
3. Rerun `deploy.sh`. It only applies Prisma changes that do not require data loss and seeds the initial catalog only when the database file is new.
4. Use `update.sh` for later deployments. It refuses non-fast-forward Git updates and does not use Prisma's `--accept-data-loss` option.

Never commit `.env` or paste its contents into chat. SMTP and cron credentials previously present in repository scripts must be revoked at their providers and replaced; removing those scripts does not remove exposed values from Git history. Do not deploy until the replacements are configured.

Do not use the legacy SSH reset procedure, which enables root/password access. Before changing SSH authentication or enabling a firewall remotely, verify key-based login in a second session and confirm the VPS's SSH port. Cron endpoints now require `Authorization: Bearer <CRON_SECRET>`; configure a trusted scheduler to call them using the new secret.
