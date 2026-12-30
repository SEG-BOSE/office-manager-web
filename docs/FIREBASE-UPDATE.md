# Firebase security checklist — Office Manager v3

This UI-only upgrade includes the previously corrected v2 rules as an offline reference in Firebase-Rules-V2-Fixed.json. It does not include service-account files, private keys or live employee data. If your v2 installation is working, keep your current deployed rules; v3 does not require a rules change. The existing Firebase project and accounts remain unchanged. **Back up your existing rules and data before modifying them. Do not replace your entire rules file with a snippet.**

## Existing nodes and new fields

- `staff/{uid}`: unchanged. The permanent `employeeId` is not regenerated. The admin role continues to use the existing trusted custom claim `auth.token.admin === true`; employee role and approval are checked against staff.
- `attendance/{id}`: existing fields `uid`, `employeeId`, `dayStart`, `workMode`, `checkInAt`, `checkOutAt` remain. New sessions use ID `shift-{uid}-{dayStart}` to reduce duplicate rows. Existing push-key attendance records remain readable.
- New optional fields on attendance: boolean `shareLocation`, and `breaks/lunch/startAt`, `breaks/lunch/endAt`, `breaks/snacks/startAt`, `breaks/snacks/endAt` numeric timestamps. An unset end time means the break is open. Older records with no breaks count as zero recorded break minutes; no retroactive break times are fabricated.
- `checkInLocation` is optional (onsite only, if the employee explicitly allows it and GPS is available); v2 does not require or capture a checkout location. Keep old records unchanged.
- `lastCheckIn/{uid}`: existing day and id fields unchanged.
- `liveLocations/{uid}`: retains lat, lng, accuracy, updatedAt and adds employeeId, workMode, attendanceId. One current location per employee, no location history. Each value is removed after sharing pauses/disconnects when possible. The admin map ignores any sample older than two minutes, samples without the matching attendance ID, checked-out shifts, breaks, hidden/offline sessions after cleanup, disabled accounts, and sessions without consent.
- `holidays`, `leaveRequests`: existing structure; work calendar reads both.

## Security rules checks

In Firebase Console → Realtime Database → Rules, check that the following are true. The frontend is **not** an authorization boundary.

1. Deny unauthenticated access. No root or ancestor rule should grant general read/write to all users. Realtime Database permissions granted at an ancestor cannot be revoked by child rules.
2. Only administrators with the trusted custom claim can read the entire `staff`, `attendance`, `leaveRequests` and `liveLocations` collections. Approved employees may read their own staff record, attendance, leave, and live location only. Preserve the existing permission for employees to read published holidays.
3. Attendance and leave employee queries use `orderByChild("uid").equalTo(auth.uid)`. Keep the `.indexOn` for `uid` and query-specific read permissions. Transactions must also be allowed to read the individual employee's own attendance record.
4. Attendance creation is an atomic update of the date-specific attendance record and lastCheckIn pointer. The server must validate the authenticated UID, assigned employee ID, valid work mode, valid day/time, numeric server timestamps, and reject changes to original UID, employee ID, work mode, dayStart and checkInAt. Reject edits after checkout; restrict employee changes to breaks, consent and checkout. Validate start/end ordering and no overlapping or repeated breaks; deny duplicate check-in, forged timestamps and cross-user writes. Keep admin-authorized correction procedures separate.
5. Allow `shareLocation` and the two break objects listed above, but do not allow arbitrary new fields. Make `checkInLocation` and `checkOutLocation` optional for v2. Legacy record fields need to remain readable.
6. Require a valid current attendance pointer, matching employee ID and work mode, active shift, explicit consent, no open break, active approved employee and fresh timestamp for all new location writes. Permit the employee to remove their own current location even if the shift has ended or the account is disabled, so onDisconnect cleanup can work. Never grant other employees access to another person's GPS.
7. Test denial cases: logged out user; user trying to read another employee's location or attendance; disabled employee; write outside shift; write during break; write after checkout; consent disabled. Test regular login, check-in, break start/end and checkout with separate test accounts first. Use a test project or Firebase Emulator / Rules Playground, not a production database with real employee locations.

The included [corrected v2 rules](Firebase-Rules-V2-Fixed.json) are for reference, not an instruction to overwrite your working deployment. If you need to make changes, back up deployed rules and verify authorization in a test project first.

Useful references:
- https://firebase.google.com/docs/database/security
- https://firebase.google.com/docs/database/security/rules-conditions
- https://firebase.google.com/docs/database/web/offline-capabilities

## Upgrade and device test

1. Back up the existing rules, update the existing repository code and rebuild the APK. Keep the same application ID and Firebase client settings. Upgrade all test devices before enabling the new location payload; previous app versions do not publish the required metadata.
2. Confirm the admin account uses its trusted custom claim; employee account is approved and has a permanent employee ID.
3. Test during a scheduled weekday (Mon–Sat, 9 AM–5 PM IST), with the employee's informed participation. Check in without sharing and verify the admin map does not show a pin. Enable sharing intentionally; verify the correct mode-specific ID appears in the admin map. Start lunch, end it, confirm sharing pauses/resumes; repeat for snacks. Stop sharing and check out. Test app hidden/closed and network loss; a stale marker should disappear within two minutes even if immediate cleanup could not reach Firebase.
4. Check the calendar, gross/actual net reports, and 48-hour standard weekly target. Missing past checkouts are not silently converted into 8-hour records.
5. Only move to real use after authorization and device tests pass. Restrict access, retention and exports to authorized staff and respect employee consent. No background-location permission is requested. A production system should also have a server-side retention/expiration job to remove abandoned live records if onDisconnect cleanup cannot complete.

If you get PERMISSION_DENIED, inspect your existing database rules. Share the relevant rules text (not private keys, employee data or passwords) for an exact merge.
