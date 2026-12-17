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

## Daily activity chart

The admin chart counts unique signed-in web accounts per Vietnam calendar day over a 14-day window. Each account has one document at `analytics_days/{day}/accounts/{analyticsUserId}`, where `day` is the Unix day number at UTC+7. A repeat visit or another device writes to the same account document for that date. A visible signed-in tab checks once a minute to record activity after midnight.

The chart starts at the first recorded day in the window. The latest-activity collection cannot reconstruct historical daily totals. Today is a partial count. Apply the new daily rules match alongside the existing latest-activity match before rolling out the frontend. The same limitations on client-side public writes apply to both collections.

## Rules and deployment

`firestore-analytics.rules` is a match-block fragment. This repository has no `firestore.rules`, `firebase.json`, or `.firebaserc`, so the currently deployed rules and any broad wildcard grants cannot be inspected here. Merge the fragment into the existing rules source, preserve its other collection matches, and inspect all overlapping wildcard matches before deployment. Firestore `allow` statements are additive: a broad matching grant can override the restrictions in this block.

The fragment permits public reads, creation and update only with the single `lastActiveAt` timestamp set to `request.time`, enforces a 64-character lowercase hex document ID, prevents timestamp regression, and denies deletion. Client-side public writes cannot establish which app account made a request or prevent fabricated IDs. Anyone who can reach Firestore can create fake users with valid server timestamps. Firebase App Check may reduce automated abuse, but it is optional and is not enabled or enforced here.

Before enabling the feature, merge and deploy these rules through the project's existing rules workflow or Firebase Console. Confirm that no overlapping wildcard grants permissive access to this collection. Rules deployment is separate from the frontend build; this change does not deploy or modify remote Firebase configuration.

The provided `analytics-8246a` Firebase snippet targets a different project than the app's existing Firebase configuration. Per the requirement to reuse the existing Firebase instance, this implementation uses the existing `db` export and does not switch projects. Confirm the intended project before merging/deploying the rules.

## GA4 for the prelaunch website

The website uses the `aocavuiveweb` Firebase app and the `G-5CGC5PXVJX` web stream. Website events use the Firebase Analytics SDK. The Firestore cards count signed-in web accounts and cumulative blog views. GA4 reports cover the visitors and events its tag can measure, including visitors who have not signed in.

### Enable collection

1. In **GA4 → Admin → Data streams**, open the web stream and confirm its measurement ID. Set the property's reporting time zone to Vietnam (`Asia/Ho_Chi_Minh`).
2. Turn **Enhanced measurement** off for this stream. Next.js sends manual page views, and the website's form events use explicit success callbacks. Keep Google tag user-provided data collection disabled. In **Redact data**, keep email redaction enabled and add any query parameters used by external authentication links that can contain private values.
3. Analytics starts automatically on tracked pages in supported browsers, including local and preview builds. Use browser debug mode to verify events in DebugView during testing.
4. In **GA4 → Admin → Key events**, add `generate_lead` with the **Once per event** counting method. Use DebugView to check both the event name and its `lead_type` parameter.

| Event | When sent | Event-specific parameters |
| --- | --- | --- |
| `page_view` | Initial load or pathname change to a tracked page | Page location and referrer |
| `launch_updates_start` | First focus or submit on the home page's updates form per page visit | None |
| `generate_lead` | After a new updates subscription is saved | `lead_type=launch_updates` |
| `sign_up` | After the registration API confirms account creation | `method=email` |

Page locations contain the route and recognized UTM parameters with letters, digits, underscores, or hyphens. Referrers contain only the external origin or a recognized internal route. Admin and blog editing routes are excluded from page views. Events do not include form values or account IDs.

### Campaigns and reports

- Append `?utm_source=old_game&utm_medium=referral&utm_campaign=prelaunch&utm_content=launcher_banner` to the real website URL for the old game's launcher. Use `utm_content=community_post` for a community post. Keep campaign tags off internal website links.
- Open **Reports → Acquisition → Traffic acquisition**. Use `Session source / medium` and filter `Session campaign` to `prelaunch`. Select `generate_lead` in the key-event columns and record sessions, key events, and the session key event rate. Use **Landing page** for entry pages and **Pages and screens** for individual `/blogs/<slug>` views.
- Use **User acquisition** or an exploration with **New users** and **Returning users** to monitor repeat website use. Keep the observed counts beside percentages.
- In **Explore → Funnel exploration**, create a closed funnel. Use `page_view` with **Page location** matching `^https?://[^/?#]+/(\?.*)?$`, then `launch_updates_start`, then `generate_lead`. Allow intervening events. Review the last 7 and 28 days and show counts alongside rates.
- For launch QA, check in [DebugView](https://firebase.google.com/docs/analytics/debugview) that a tagged landing and each in-site route change send one page view. Check that a first form interaction sends one start event, a saved subscription sends one lead event, and a successful registration sends one `sign_up`. Invalid submissions, duplicate subscriptions and failed requests should send no success event. Compare the test subscription with its corresponding Firestore `subscribers` record.
