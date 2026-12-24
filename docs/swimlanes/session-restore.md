# Session Restore

The app decides which page to show when it is opened or reloaded.

| | |
|---|---|
| Status | Implemented |
| Requirements | `FR-AUTH` |

![Session restore swimlane diagram with the lanes User, Frontend, Backend and Database](images/session-restore.png)

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- A user with a valid refresh token stays signed in and receives a new token pair.
- A signed-in user who opens the sign-in or sign-up page goes straight to the workspace.
