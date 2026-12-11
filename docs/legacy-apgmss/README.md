# Legacy APGMSS Review

This folder records the unique concepts reviewed from the independent predecessor:

`D:\AI-Powered Grievance Management and Solution System`

The complete predecessor source and Git history are preserved in the external cleanup archive. Its implementation was not merged wholesale because it uses a different schema and contains unresolved authentication, migration, OCR, IPFS, and authorization defects.

## Concepts Retained

- Category-specific workflow templates
- Explicit workflow-state history
- Notification-retention cleanup
- Supabase Edge Function experimentation
- Immutable status-audit experimentation
- The original literature review

## Why the Code Was Not Copied into Active Runtime Paths

### Workflow Tables

The legacy migration uses UUID grievance IDs while the canonical schema uses integer IDs. Its policies query a nonexistent `auth.users.role`, omit an INSERT policy for workflow creation, and depend on a trigger function that is not reliably defined.

The workflow concept remains useful, but it requires a new canonical migration, server-side transition API, RLS design, and tests.

### Notifications

The legacy notification table uses `read`, while the canonical UI uses `is_read`. It also uses a UUID grievance foreign key where the canonical grievance ID is an integer.

The retention concept should be reimplemented against the canonical schema rather than copying the migration.

### IPFS / Status Edge Function

The legacy function uses an anonymous Supabase client, references a nonexistent public `users` table, has no working IPFS authentication, and does not authenticate the triggering request sufficiently. It was retained only in the external archive.

### Authentication and OCR

The predecessor mixed local role selection with Supabase sessions and used browser-incompatible PDF/OCR assumptions. The canonical application keeps its own authentication and document-analysis paths.

## External Archive

The external archive and bundle created during cleanup are the authoritative record for all legacy source files, migrations, functions, and local modifications.
