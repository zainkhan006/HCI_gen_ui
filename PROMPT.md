# Codex prompt for the Roomtone study

## Goal

Build and push a working music player for an undergraduate HCI study on emotion-adaptive navigation. Participants will use their own devices to access a shared Node server. Work in `zainkhan006/HCI_gen_ui` and push the verified source to `main`. Keep participant data on the server.

## Context and scope

Inspect the current repository before editing. Use an original visual identity and familiar music player controls. Use the smallest stack that supports the full flow and can be tested in the workspace. Participants need no account or external music service. Make original short instrumental tracks for each mood and provide working play, pause, seeking, and track selection. Limit changes to the player, survey, CSV writer, and the files needed to run or verify them.

Use the attached `SKILL(1).md` for interaction and visual design. Where it conflicts with `frontend-developer.mdc`, follow `SKILL(1).md`. Apply `karpathy-guidelines.mdc` to coding decisions and `humanizer.mdc` to interface copy, study questions, question options, and documentation. Use `SKILL.md` and `openai.yaml` for concise, action-first updates. If a material requirement is still unclear, ask through the question form and keep the form available until the user answers.

## Participant flow

1. Ask “How are you feeling right now?” Present exactly three mood options named Happy, Depressed, and Excited.
2. Open the matching player when someone picks a mood. Happy uses warm colors, a browse view with cards, and upbeat tracks. Depressed uses a calmer layout, one featured track, an optional track list, and gentle music. Excited uses bold accents, a quick-play queue, and faster tracks. Keep player controls and **Exit session** in predictable places.
3. When someone selects **Exit session**, pause the player and open a keyboard-accessible survey dialog. Give each question a 1–5 scale with labeled endpoints. Ask how well the site fit their mood, how easy it was to find and play music, and how they feel now compared with before the session. Include an optional comment and an easy way to skip.
4. Tell people what the study organizer receives if they submit. Keep the CSV format out of participant-facing copy. Store a row only after submission. Show a confirmation after a successful write. On failure, keep the answers available for retry.

## Constraints

Save a private server-side CSV with the UTC timestamp, random session ID, selected mood, three ratings, and optional comment. Validate on the server, escape comments for spreadsheets, and keep retries from creating duplicate rows. Keep real participant records and test data out of Git and away from public routes. Document how to run one server instance and configure a persistent CSV path. Hosting is outside this commit unless the user names a service and asks for deployment.

Use semantic controls, visible focus, readable contrast, and responsive layouts. Keep motion brief and honor reduced-motion preferences. Use plain language and avoid medical claims.

## Done

Test the three mood paths from selection through playback, navigation, exit, and survey. Verify that each submitted survey adds one row to the same CSV. Check that skips, invalid submissions, and duplicate retries do not add extra rows and that the CSV URL is unavailable to participants. Verify the layout at desktop and phone widths. Run `npm test` where the implementation uses the repository’s Node scripts. Push only the project files to `main` and confirm the remote commit. Report any check you could not run and make the prompt available in the repo.

This prompt is for an agentic tool with real system access. Review the repository, paths, permissions, and scope before pasting. Ask before any destructive change, force push, or publication of participant data.
