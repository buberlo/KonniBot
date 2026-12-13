import { classify, type ToolClass } from "../shared/aaf-gate/policy.ts";
import { resolveAgentsCall } from "../shared/agents-tool-names.ts";
import { KNOWN_READ_SLUGS } from "../shared/outbound.ts";
import { EMAIL_READ_TOOL_NAMES } from "../shared/email.ts";
import { PHONE_TOOL_NAMES, isPhoneWrite, phoneToolSends } from "../packages/phone-protocol/src/phone-apps.ts";
import { parseToolCall } from "./browser/tools.ts";

const classes: Record<ToolClass, readonly string[]> = {
  read: [
    "Read", "read", "ls", "find", "grep", "screenshot", "Glob", "Grep", "LS", "WebSearch", "WebFetch", "ToolSearch", "ListMcpResourcesTool", "ReadMcpResourceTool",
    "TaskList", "TaskGet", "list_files", "read_file", "get_screen_size", "exec_status", "get_window_state", "list_windows", "read_screen", "list_apps", "get_app_state", "get_desktop_state",
    "get_cursor_position", "clipboard_read", "status", "app_info", "browser_read", "browser_get_page",
    "search_tools", "mcp_search_tools", "mcp_describe_tool", "computer_tools_status", "find_tool", "use_tool", "describe_tool", "session_read",
    "tool_result_read", "list_shared_computers", "list_room_targets", "assignment_status", "list_bots", "usage_limits",
    "list_rooms", "list_threads", "list_models", "list_team_setup", "list_team_library", "x_search", "research_search",
    "research_endpoint", "what_changed", "meeting_status", "check_app_hosting", "session_search", "trigger_info",
    "list_waits", "board_list", "skills_list", "list_unread_notifications", "data_describe", ...EMAIL_READ_TOOL_NAMES, ...KNOWN_READ_SLUGS, "COMPOSIO_SEARCH_TOOLS", "COMPOSIO_GET_TOOL_SCHEMAS",
    "GMAIL_LIST_DRAFTS", "GMAIL_GET_DRAFT", "HIGHLEVEL_MCP_CONTACTS_GET_CONTACTS",
    "HIGHLEVEL_MCP_OPPORTUNITIES_GET_PIPELINES", "HIGHLEVEL_MCP_OPPORTUNITIES_SEARCH_OPPORTUNITY",
    "mcp_gmail_search_threads", "mcp_gmail_get_thread", "mcp_gmail_get_message", "mcp_gmail_list_labels", "mcp_gmail_list_drafts",
    "agent_browser_status", "agent_browser_snapshot", "agent_browser_read", "agent_browser_screenshot", "agent_browser_wait",
  ],
  draft: [
    "AskUserQuestion", "ask_user", "create_options_card", "show_widget", "show_draft", "show_html",
    "propose_team_setup", "propose_bot_deletion", "propose_profile", "propose_model", "propose_team_memory",
    "request_credential", "request_sign_in", "EMAIL_SAVE_DRAFT", "GMAIL_CREATE_EMAIL_DRAFT", "mcp_gmail_create_draft", "GMAIL_UPDATE_DRAFT", "decide", "extract",
  ],
  internal_write: [
    "Write", "Edit", "write", "edit", "MultiEdit", "NotebookEdit", "TodoWrite", "TaskCreate", "TaskUpdate", "copy_from_computer",
    "copy_to_computer", "write_file", "make_folder", "EnterPlanMode", "ExitPlanMode", "coordinate_bots", "select_computer",
    "reset_cloud_computer", "restart_browser", "close_thread", "rename_thread", "set_main_thread", "chat_folders", "workflow_edit",
    "start_thread", "burst", "attach_file", "post_to_room", "post_to_thread", "create_bot", "manage_room", "edit_image",
    "generate_image", "generate_video", "generate_speech", "leave_meeting", "post_meeting_notes", "send_voice_note",
    "memory_update", "retry_thread", "memory_log", "trigger", "delete_trigger", "wait_until", "cancel_wait", "check_back", "board_add",
    "board_update", "skill_manage", "app_settings", "mark_notifications_read", "GOOGLEDRIVE_UPLOAD_FILE", "HIGHLEVEL_MCP_CONTACTS_UPDATE_CONTACT",
    "mcp_gmail_label_message", "mcp_gmail_label_thread", "mcp_gmail_unlabel_message", "mcp_gmail_unlabel_thread",
    "data_load", "data_sql", "data_show", "data_export", "EMAIL_MOVE_MESSAGES", "ask_for_computer", "agent_browser_close",
  ],
  unrestricted: [
    "Bash", "bash", "powershell", "shell", "apply_patch", "shell_command", "click", "move", "drag", "type_text", "key_press",
    "scroll", "open_url", "exec", "launch_app", "set_value", "focus_window", "clipboard_write", "perform_secondary_action",
    "run_applescript", "run_powershell", "run_command", "open_app", "tap_text", "tap", "swipe", "press", "Task", "Agent", "Skill",
    "shared_computer", "run_workflow", "vm_exec", "fill_login", "research_call", "mcp_server", "computer", "computer_use",
    "agent_browser_open", "agent_browser_navigate", "agent_browser_click", "agent_browser_fill", "agent_browser_type",
    "agent_browser_press", "agent_browser_select", "agent_browser_check", "agent_browser_hover", "agent_browser_drag",
    "agent_browser_scroll", "agent_browser_upload", "agent_browser_eval", "agent_browser_dialog", "agent_browser_tabs",
  ],
  send: ["EMAIL_SEND_MESSAGE", "GMAIL_SEND_EMAIL", "GMAIL_SEND_DRAFT", "OUTLOOK_SEND_EMAIL", "OUTLOOK_SEND_DRAFT", "post_in_meeting_chat", "join_meeting", "message_person", "report_bug", "share"],
  publish: ["publish_page", "unpublish_page", "publish_app"],
  status_transition: [],
  review_solicitation: [],
  listing_write: [],
  price_change: [],
  ad_spend: [],
  purchase: [],
  delete_internal: [],
  delete_external: [],
};

const mapping: Record<string, ToolClass> = Object.fromEntries(
  (Object.entries(classes) as [ToolClass, readonly string[]][]).flatMap(([toolClass, names]) =>
    names.map((name) => [`${name}:*`, toolClass]),
  ),
);
for (const name of PHONE_TOOL_NAMES) {
  mapping[`${name}:*`] = phoneToolSends(name) ? "send" : isPhoneWrite(name) ? "internal_write" : "read";
}
for (const name of ["chat_folders", "agent_browser_tabs", "app_settings", "manage_room"]) {
  mapping[`${name}:list`] = "read";
}
for (const action of ["list_files", "read_file", "computer_tools"]) mapping[`shared_computer:${action}`] = "read";
mapping["computer:screenshot"] = "read";
mapping["computer_use:screenshot"] = "read";
mapping["select_computer:"] = "read";
mapping["EMAIL_READ_MESSAGE:save_attachments"] = "internal_write";

export function classifyGateTool(tool: string, input: unknown): ToolClass | null {
  const args = input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const name = tool.replace(/^mcp__(?:agents|browser|data|email|device|computer)__/, "");
  const browser = name.startsWith("agent_browser_") ? parseToolCall(name, args) : null;
  const call = browser?.ok ? { name: browser.call.name, arguments: browser.call.input } : resolveAgentsCall(name, args);
  const rawAction = (call.arguments as Record<string, unknown>).action;
  const action = call.name === "EMAIL_READ_MESSAGE" && args.save_attachments === true ? "save_attachments"
    : call.name === "select_computer" && args.surface ? "select"
    : typeof rawAction === "string" ? rawAction : "";
  return classify(mapping, call.name, action);
}
