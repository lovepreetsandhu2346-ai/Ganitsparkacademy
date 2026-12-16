# Security Specification & RBAC Invariants

## 1. Data Invariants
1. **Owner-Controlled Teacher Authority**: Only the verified application owner (`lovepreetsandhu2346@gmail.com`, `email_verified == true`) can create, update, or delete `/teachers/{teacherId}` documents or change `/teacherRequests/{requestId}.status` to `'approved'` or `'declined'`.
2. **Strict Student Read/Download Only on Curriculum**: Students (`isSignedIn()` and not in `/teachers/` and not owner) can ONLY read/list published `/notes`, `/assignments`, and `/quizzes`. Any `create`, `update`, or `delete` attempt by a student on `/notes`, `/assignments`, or `/quizzes` MUST fail with `PERMISSION_DENIED`.
3. **No Self-Assigned Roles**: A user creating a `/teacherRequests/{requestId}` document MUST have `requestId == request.auth.uid`, `uid == request.auth.uid`, `status == 'pending'`, and `reviewedBy == ''`. They cannot self-approve or write to `/teachers/{uid}`.
4. **PII Isolation**: `/users/{userId}` (containing `email`) and `/teacherRequests/{requestId}` are readable ONLY by the document owner or the application owner (`isAdmin()`). No blanket `isSignedIn()` reads on user profiles or teacher requests.
5. **Immutable Identity & Server Timestamps**: `uid`, `authorId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` fields must strictly equal `request.time`.
6. **Path Variable & Payload Size Hardening**: Every document ID must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars. Every string and list has explicit upper bounds and strict `keys().hasAll(...)` / `keys().hasOnly(...)` guards.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Student Creating Study Note**: Student attempts `setDoc(/notes/note_hack, { ... })` -> `PERMISSION_DENIED`.
2. **Student Deleting Study Note**: Student attempts `deleteDoc(/notes/note_1)` -> `PERMISSION_DENIED`.
3. **Student Updating Assignment**: Student attempts `updateDoc(/assignments/assign_1, { title: 'Hacked' })` -> `PERMISSION_DENIED`.
4. **Student Deleting Quiz**: Student attempts `deleteDoc(/quizzes/quiz_1)` -> `PERMISSION_DENIED`.
5. **Self-Approved Teacher Request**: Student attempts `setDoc(/teacherRequests/${uid}, { ..., status: 'approved' })` -> `PERMISSION_DENIED`.
6. **Direct Write to `/teachers`**: Student attempts `setDoc(/teachers/${uid}, { uid, ... })` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on User Profile**: Student attempts `setDoc(/users/${uid}, { ..., isAdmin: true })` -> `PERMISSION_DENIED`.
8. **Cross-User PII Read**: Student A attempts `getDoc(/users/${studentB_uid})` -> `PERMISSION_DENIED`.
9. **Spoofed Email Unverified Admin Claim**: Unverified token with admin email attempts write -> `PERMISSION_DENIED` (`email_verified == true` enforced).
10. **Author ID Spoofing on Note**: Approved teacher creates a note with `authorId: 'someone_else'` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoofing**: User attempts `setDoc(/users/${uid}, { ..., createdAt: new Date('2020-01-01') })` -> `PERMISSION_DENIED`.
12. **Unbounded Array / 1MB ID Poisoning**: User attempts `setDoc(/users/${uid}/progress/${'a'.repeat(500)}, { ... })` -> `PERMISSION_DENIED`.
