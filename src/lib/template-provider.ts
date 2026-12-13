const ASKED = "konnibot.provider.asked";

export function providerChoiceAsked(): boolean {
  try { return localStorage.getItem(ASKED) === "1"; } catch { return false; }
}

export function rememberProviderChoice(): void {
  try { localStorage.setItem(ASKED, "1"); } catch { /* a private window can refuse storage */ }
}
