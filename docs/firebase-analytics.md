# Lightweight user analytics

The admin page reads three Firestore aggregation counts from `analytics_users` and computes stickiness as DAU / MAU. The rolling windows use Asia/Ho_Chi_Minh calendar dates: today, today plus the preceding 6 dates, and today plus the preceding 29 dates. The client runs all three `getCountFromServer()` queries concurrently, reconciles their independent snapshots to preserve DAU ≤ WAU ≤ MAU, and caches successful results in memory for five minutes. Refresh is manual; no listener or polling is used.

## Firestore data

Each account has one `analytics_users/{analyticsUserId}` document with exactly:

```ts
interface AnalyticsUser {
  lastActiveAt: Timestamp;
}
```

The ID is lowercase SHA-256 of `aocavuive:analytics:v1:${AuthUser.id}`. The frontend does not persist names, email addresses, student IDs, tokens, or profile data. The API `AuthUser.id` is the stable cross-device account key available in this frontend; the frontend cannot verify whether the API assigns opaque IDs. A hash of an enumerable ID is pseudonymous and can be guessed with a dictionary, so it does not guarantee anonymity. No browser ID fallback is used: tracking is skipped if the stable account ID or Web Crypto is unavailable.

Activity tracking runs after `useAuth` restores an authenticated session or observes the login event, on visible authenticated application routes, and when an authenticated tab becomes visible. It is deduplicated in memory and with a localStorage marker scoped to the analytics ID and Vietnam date. The marker is written only after Firestore confirms the write. Failures are swallowed and do not affect the app.

## Rules and deployment

`firestore-analytics.rules` is a match-block fragment. This repository has no `firestore.rules`, `firebase.json`, or `.firebaserc`, so the currently deployed rules and any broad wildcard grants cannot be inspected here. Merge the fragment into the existing rules source, preserve its other collection matches, and inspect all overlapping wildcard matches before deployment. Firestore `allow` statements are additive: a broad matching grant can override the restrictions in this block.

The fragment permits public reads, creation and update only with the single `lastActiveAt` timestamp set to `request.time`, enforces a 64-character lowercase hex document ID, prevents timestamp regression, and denies deletion. Client-side public writes cannot establish which app account made a request or prevent fabricated IDs. Anyone who can reach Firestore can create fake users with valid server timestamps. Firebase App Check may reduce automated abuse, but it is optional and is not enabled or enforced here.

Before enabling the feature, merge and deploy these rules through the project's existing rules workflow or Firebase Console. Confirm that no overlapping wildcard grants permissive access to this collection. Rules deployment is separate from the frontend build; this change does not deploy or modify remote Firebase configuration.

The provided `analytics-8246a` Firebase snippet targets a different project than the app's existing Firebase configuration. Per the requirement to reuse the existing Firebase instance, this implementation uses the existing `db` export and does not switch projects. Confirm the intended project before merging/deploying the rules.
