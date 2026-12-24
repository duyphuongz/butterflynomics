# Swimlane Diagrams

Each document shows one function of Butterflynomics as an activity diagram with swimlanes, based on UML 2.5.1.

| Function | Description | Status |
|---|---|---|
| [Article Analysis](article-analysis.md) | A user pastes a news link and receives a report, which is also saved. | Planned |
| [Sign Up](sign-up.md) | A visitor creates an account and enters the workspace. | Implemented |
| [Sign In](sign-in.md) | A user signs in with email and password. | Implemented |
| [Session Restore](session-restore.md) | The app decides which page to show when it is opened or reloaded. | Implemented |
| [Token Renewal](token-renewal.md) | The frontend renews the tokens in the background while the user works. | Implemented |
| [Change Password](change-password.md) | A signed-in user changes their password on the Account page. | Implemented |
| [Sign Out](sign-out.md) | A signed-in user signs out and returns to the home page. | Implemented |
| [Hot News](hot-news.md) | The Overview page shows the three stories with the widest coverage. | Implemented |
| [Story Summary](story-summary.md) | A user opens a hot news story, reads its articles and expands the AI summary. | In progress |

## How to read the diagrams

| Symbol | UML element | Meaning |
|---|---|---|
| Solid circle | Initial node | The activity starts here |
| Circle with a solid center | Activity final node | The activity ends here |
| Rectangle | Action | One step, named with a verb |
| Diamond with a question inside | Decision node | The answer decides which flow is taken |
| `[text]` on an arrow | Guard | The answer that leads to that flow |
| Rectangle marked `«datastore»` | Data store | Data kept in the database |
| Arrow | Activity edge | The order of steps, or data moving to or from a data store |
| Horizontal lane | Activity partition | Who performs the actions in the lane |

The diagrams follow these rules:

- Each diagram has one initial node, and every path of actions ends in an activity final node.
- Every decision asks one question, and every flow that leaves it carries one answer as its guard. The answers do not overlap and cover all cases.
- When several arrows from other steps or decisions enter one step, any one of them starts it.
- An arrow from a data store to an action reads data. An arrow from an action to a data store saves data.

The notation differs from strict UML in three ways to keep the diagrams easy to read: the question is written inside the decision diamond, actions have square corners, and alternative flows go straight into the next step without a merge node.
