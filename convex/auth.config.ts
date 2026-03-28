export default {
  providers: [
    {
      // Clerk Frontend API URL — set CLERK_JWT_ISSUER_DOMAIN in the Convex dashboard
      // npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-clerk-domain>.clerk.accounts.dev
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
