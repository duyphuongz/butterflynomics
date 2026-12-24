# Token Renewal

The frontend renews the tokens in the background while the user works.

| | |
|---|---|
| Status | Implemented |
| Requirements | `FR-AUTH` |

![Token renewal swimlane diagram with the lanes User, Frontend, Backend and Database](images/token-renewal.png)

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- Tokens are renewed when the access token has less than 30 seconds left.
- The backend checks the refresh token and issues a new token pair only when it is valid.
- If the server answers `401`, the frontend renews the tokens and sends the request once more.
- After signing in again, the user returns to the page they were on.
