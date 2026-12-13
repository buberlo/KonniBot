export function registerAafGate(ipcMain, localOnly, requireMainWindow, localWorkspace, request) {
  const channel = "aaf-gate:request";
  ipcMain.handle(channel, localOnly(channel, async (event, principal, command) => {
    requireMainWindow(event);
    if (!localWorkspace() || typeof principal !== "string" || !/^(?:\*|[\w-]{1,128})$/.test(principal)) {
      throw new Error("AAF Gate requires a local workspace and a valid bot.");
    }
    const route = `/api/aaf-gate?bot=${encodeURIComponent(principal)}`;
    const method = command === undefined ? "GET" : "POST";
    const body = command === undefined ? undefined : JSON.stringify(command);
    const response = await request(route, {
      method, body, headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("AAF Gate could not complete the request.");
    return response.json();
  }));
}
