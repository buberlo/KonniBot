# AAF Gate

Open **AAF Gate** in the sidebar, the sidebar’s **+** menu beside Template Gallery, or an empty conversation. Workspace administrators can change the policy, pause tool calls, and inspect decisions. KonniBot enables Balanced by default.

## Policies and the kill switch

| Preset | Behavior |
| --- | --- |
| Balanced | Allows classified reads, drafts, internal writes, and general-purpose execution, subject to existing KonniBot permissions. Internal writes and general-purpose execution in unattended runs are configurable and start enabled. The preset uses 1,000 calls per class, per bot, per hour. |
| Read-only | Allows classified reads. The starting allowance is 160 calls per bot per hour. |
| Pilot 1 | Allows reads and drafts in unattended runs, and internal writes in attended runs. It blocks sends and general-purpose execution, including shells and browser actions that can submit forms. The hourly allowances are 160 reads, 40 drafts, and 80 internal writes per bot. |
| Off | Bypasses class and call-limit decisions. The kill switch and audit still apply, along with KonniBot’s ordinary permissions. |

Choose a preset to populate the policy editor, adjust individual class levels or call limits, then save. A call that requires approval uses an existing approval path where one is connected. The connected-app relay uses its existing outbound control, and paired-phone sends use the phone confirmation flow. Dispatches without a connected approval path return `approval_required`. AAF Gate preserves the restrictions of KonniBot’s existing permissions.

The kill switch applies at the next covered dispatch. Pause one bot or select **All bots** to pause the workspace. Resuming all bots lifts the workspace stop while preserving individual stops. Calls that have already started can finish. Each bot’s call allowance uses a rolling window and counts admissions, including decisions sent to an approval path. A denial does not consume an allowance.

The test bench evaluates a tool name and JSON arguments under the saved policy. Select a bot to include that bot’s current stop and usage. Simulations leave the tools, audit, and allowance untouched. AAF Gate classifies tool operations. For example, a browser tab listing is a read, while opening a tab is a general-purpose computer action.

## Audit

The harness stores `aaf-gate.sqlite` in the workspace’s data directory. Every gate decision records its bot, tool, class, time, outcome, reason, and request and policy hashes. Argument values and tool output stay out of the audit database. Policy changes and stop or resume actions share the same chain.

Each entry includes its sequence number and the previous entry’s SHA-256 hash. Verification recomputes the hashes from canonical JSON and checks the stored head. It detects edits, deleted rows, reordering, and a missing tail. Save a verified head outside the database if you also need to detect replacement of the database and its head. The SQL store uses append-only triggers and one transaction for admission, quota accounting, and the audit append.

## Command line

Provide the exact directory for the workspace or external harness. You can also set `OMB_DATA_DIR`.

```bash
pnpm gate status --data-dir "$WORKSPACE_DATA"
pnpm gate stop --data-dir "$WORKSPACE_DATA" --bot "$BOT_ID"
pnpm gate resume --data-dir "$WORKSPACE_DATA" --bot "$BOT_ID"
pnpm gate audit --data-dir "$WORKSPACE_DATA" --bot "$BOT_ID" --summary
pnpm gate verify --data-dir "$WORKSPACE_DATA"
pnpm gate verify --data-dir "$WORKSPACE_DATA" --anchor "$SAVED_HEAD"
pnpm gate preset pilot-1 --data-dir "$WORKSPACE_DATA"
pnpm gate simulate EMAIL_SAVE_DRAFT --data-dir "$WORKSPACE_DATA" --bot "$BOT_ID" --unattended
```

Omit `--bot` for the workspace stop or the workspace-wide audit. Use `pnpm gate help` for the full command list. An external harness can call `pnpm gate check TOOL --data-dir DIR --bot ID --args JSON` immediately before dispatch, and run the tool only when the command exits successfully. Use `--unattended` for runs without a person. Keep authorization and any approval workflow in the calling harness. Exported gallery templates are instructions for their target harness. Enforcement in that harness requires an adapter or a pre-dispatch check.

A standing external runtime can opt into enforcement on its KonniBot agents-MCP calls by setting `OMB_AAF_GATE=1` in the proxy environment alongside its existing runtime token. See the [external runtime setup](self-hosting.md).

## Coverage and verification

KonniBot checks the agents MCP bridge, connected-app relay, built-in browser, data, email, paired-phone and cloud-computer endpoints, and the host, VM and VPS computer bridges. Claude Code uses a synchronous `PreToolUse` hook when KonniBot hooks are enabled. OpenAI-compatible and Pi turns that mount the authenticated agents bridge also check adapter-dispatched tools. Pi checks its native tools through its extension. Unclassified calls at a covered dispatch are denied while class enforcement is on.

Native tools that another engine runs internally without a supported pre-dispatch hook, saved-step execution initiated by a person, past calls, and tools in independent external processes are outside this coverage. Keep engine sandboxing and computer-use permissions in place. KonniBot stores audit records in its own event schema. Python aaf-gate databases require a separate migration.

Run the fixture-backed qualification from the repository root.

```bash
pnpm exec vitest run shared/aaf-gate/gate.test.ts server/aaf-gate.e2e.test.ts server/aaf-gate-tools.test.ts src/components/aaf-gate/GateDashboard.dom.test.ts
```

The end-to-end test launches a disposable harness with the fake engine. It proves that denied MCP calls do not create a draft, the same dispatch works after resume, and the resulting audit chain verifies. The store tests cover expiry, decision replay, and deliberate SQLite edits and truncation. For manual checks, launch a fixture using the [verification guide](verification/README.md).

The TypeScript port is adapted from Konrad Kern’s aaf-gate under Apache-2.0. [Upstream project](https://github.com/buberlo/aaf-gate) · [NOTICE](../NOTICE) · [Apache license copy](../shared/aaf-gate/LICENSE)
