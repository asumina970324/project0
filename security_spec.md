# Firestore Security Specification (Phase 0)

## Data Invariants
1. **Default Deny & Verified Auth:** All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`. Unlisted collections (including `/test/connection`) fall through to `allow read, write: if false`.
2. **No Blanket Workspace Enumeration:** `/workspaces` `allow list` is `false`. Users can only read a known workspace document ID if they are the owner, bootstrapped/DB admin, invited via `/invites/{email}`, or `openEditForSignedIn == true`.
3. **Master Gate on Subcollections:** Every subcollection document (`skins`, `characters`, `weapons`, `combos`, `banners`, `news`, `submissions`) requires `workspaceId` in the document payload to equal the parent path `{workspaceId}`. Contributors can read the catalog (`isWorkspaceContributor`), while direct catalog writes require `isWorkspaceDirectEditor` (Owner/Admin or explicitly unlocked `requireApproval == false`).
4. **PII Isolation:** Friend email addresses are stored exclusively inside `/workspaces/{workspaceId}/invites/{inviteEmail}` and are readable only by the workspace owner/admin or the invited user matching `request.auth.token.email`. Submission documents store display names only and are readable only by QTV (`isWorkspaceOwnerOrAdmin`) or the submission author.
5. **QTV Moderation & Terminal State Locking:** Contributors create `/submissions` with `status == 'pending'`, `authorUid == request.auth.uid`, and no `reviewedByUid`. Only QTV (`isWorkspaceOwnerOrAdmin`) can transition a `pending` submission to `'approved'` or `'rejected'` with `reviewedByUid == request.auth.uid`.
6. **Temporal & Identity Integrity:** `createdAt == request.time` on `create` and immutable on `update`; `updatedAt == request.time` on every write; `ownerUid` / `addedByUid` / `updatedByUid` / `authorUid` must match `request.auth.uid`.
7. **Strict Payload Boundaries:** Every document enforces exact key allowlists (`hasAll` + `hasOnly`), `affectedKeys().hasOnly(...)` on `update`, bounded array sizes, and `.size()` caps on every string.

## The "Dirty Dozen" Payloads (Must All Return `PERMISSION_DENIED`)
1. Unauthenticated read/write on `/workspaces/main-studio/skins/s1` (`request.auth == null`).
2. Email spoofing: `email == "asumina970324@gmail.com"` with `email_verified == false`.
3. Workspace list scraping (`list` on `/workspaces`).
4. Shadow field injection (`isAdmin: true` or `ghost: 1`) on `create` or `update` of a Skin.
5. Identity spoofing: setting `updatedByUid` to another user's UID when creating/updating a Skin.
6. Client-forged timestamps (`createdAt` or `updatedAt` != `request.time`).
7. Non-owner toggling `openEditForSignedIn` or changing `ownerUid` on `/workspaces/main-studio`.
8. Unauthorized non-invited user listing `/workspaces/main-studio/skins` when `openEditForSignedIn == false`.
9. Non-owner reading or listing `/workspaces/main-studio/invites` (PII scraping).
10. Cross-workspace poisoning: writing `workspaceId: "other-ws"` inside `/workspaces/main-studio/skins/s1`.
11. ID poisoning: creating a document with an invalid ID containing `/` or >128 chars, or oversized string (>850KB `imageUrl`, >120 chars `name`).
12. Cross-user private state tampering: User B reading or writing `/users/userA/private/gachaState`.
