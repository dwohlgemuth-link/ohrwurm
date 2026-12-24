type PermissionsApi = { state?: (name: string) => unknown }
type HostWindow = Window & { claude?: { use?: (name: string) => Promise<PermissionsApi | null> } }

/** Browser, die in andere Apps eingebaut sind, geben das Mikrofon meist nicht frei. */
export function isInAppBrowser(ua = navigator.userAgent): boolean {
  if (/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Pinterest|LinkedInApp|Line\/|GSA\/|; wv\)/i.test(ua)) return true
  // iOS-WebViews nennen kein "Safari", echte Browser schon
  return /iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua)
}

/** Kann hier sicher nicht aufgenommen werden? Fragt nichts an und zeigt keinen Dialog. */
export async function isMicBlocked(): Promise<boolean> {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return true
  try {
    // Als Claude-Artifact verrät die Umgebung selbst, ob es das Mikrofon gibt
    const permissions = await (window as HostWindow).claude?.use?.('permissions')
    if ((await permissions?.state?.('microphone')) === 'unavailable') return true
  } catch {
    /* unbekannt, dann entscheidet der echte Versuch */
  }
  return false
}
