# Sign In

A user signs in with email and password.

| | |
|---|---|
| Status | Implemented |
| Requirements | `FR-AUTH` |

![Sign-in swimlane diagram with the lanes User, Frontend, Backend and Database](images/sign-in.png)

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- An access token is valid for 30 minutes and a refresh token for 14 days.
- With **Remember me**, the session continues after the browser is closed.
