export type RhJwtPayload = {
  sub?: string
  user_name?: string
  username?: string
  nickName?: string
  mobile?: string
  exp?: number
}

export type RhAccountInfo = {
  userId: string
  displayName: string
  avatar?: string
  totalCoin?: string
  walletBalance?: string
}

export function getCookie(name: string): string {
  const prefix = `${name}=`
  return (
    document.cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(prefix))
      ?.slice(prefix.length) ?? ""
  )
}

function getParentDomain(): string {
  const host = window.location.hostname
  if (host === "localhost" || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return ""
  const parts = host.split(".")
  return parts.length >= 2 ? `.${parts.slice(-2).join(".")}` : ""
}

function setSharedCookie(name: string, value: string): void {
  const encoded = encodeURIComponent(value)
  const secure = window.location.protocol === "https:" ? ";Secure" : ""
  const domain = getParentDomain()
  document.cookie = `${name}=${encoded};Path=/;Max-Age=604800;SameSite=Lax${secure}`
  if (domain) {
    document.cookie = `${name}=${encoded};Path=/;Max-Age=604800;SameSite=Lax;Domain=${domain}${secure}`
  }
}

export function getRhAccessToken(): string {
  const fromCookie = getCookie("Rh-Accesstoken")
  const fromStorage = localStorage.getItem("Rh-Accesstoken") ?? ""
  const token = decodeURIComponent(fromCookie || fromStorage)
  if (fromCookie && fromCookie !== fromStorage) localStorage.setItem("Rh-Accesstoken", token)
  if (!fromCookie && fromStorage) setSharedCookie("Rh-Accesstoken", token)
  return token
}

export function getSsoLoginUrl(returnUrl = window.location.href): string {
  const loginUrl = new URL("https://www.runninghub.cn/sso-login")
  loginUrl.searchParams.set("returnUrl", returnUrl)
  return loginUrl.toString()
}

function getPopupReturnUrl(): string {
  const url = new URL("/sso-popup-callback", window.location.origin)
  url.searchParams.set("from", window.location.href)
  return url.toString()
}

export function redirectToRhLogin(): void {
  const url = getSsoLoginUrl(getPopupReturnUrl())
  const loginWindow = window.open(url, "runninghub-sso-login", "width=520,height=720")
  if (loginWindow) {
    loginWindow.focus()
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type !== "rh-sso-login-complete") return
      window.removeEventListener("message", onMessage)
      window.clearInterval(timer)
      try {
        loginWindow.close()
      } catch {
        // ignore
      }
      window.location.reload()
    }
    const timer = window.setInterval(() => {
      if (!loginWindow.closed) return
      window.clearInterval(timer)
      window.removeEventListener("message", onMessage)
      if (getRhAccessToken()) window.location.reload()
    }, 800)
    window.addEventListener("message", onMessage)
    return
  }

  try {
    if (window.top && window.top !== window) {
      window.top.location.href = getSsoLoginUrl()
      return
    }
  } catch {
    // Cross-origin frame access can throw; fall back to current window navigation.
  }
  window.location.href = url
}

export function decodeRhToken(): RhJwtPayload | null {
  const token = getRhAccessToken()
  if (!token) return null
  const parts = token.replace(/^Bearer\s+/i, "").split(".")
  if (parts.length < 2) return null
  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), "=")
    const decoded = atob(padded)
    const bytes = Uint8Array.from(decoded, (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function authHeaders(): HeadersInit {
  const token = getRhAccessToken()
  return {
    "content-type": "application/json",
    ...(token ? { Authorization: `Bearer ${token.replace(/^Bearer\s+/i, "")}` } : {}),
  }
}

export async function fetchRhAccountInfo(): Promise<RhAccountInfo | null> {
  const payload = decodeRhToken()
  const userId = payload?.sub
  if (!getRhAccessToken() || !userId) return null

  const res = await fetch("/uc/getUserInfo", {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
    body: JSON.stringify({ userId }),
  })
  const body = await res.json().catch(() => null)
  const data = body?.data ?? body
  if (!res.ok || !data) return null

  return {
    userId: data.id || userId,
    displayName:
      data.nickName ||
      data.mobile ||
      data.email ||
      payload.nickName ||
      payload.user_name ||
      payload.username ||
      `User ${userId}`,
    avatar: data.headIcon,
    totalCoin: data.totalCoin == null ? undefined : String(data.totalCoin),
    walletBalance: data.walletInfo?.balance == null ? undefined : String(data.walletInfo.balance),
  }
}

export async function logoutRhAccount(): Promise<void> {
  await fetch("/uc/logout", {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
    body: "{}",
  }).catch(() => undefined)

  for (const key of ["Rh-Accesstoken", "Rh-Refreshtoken", "Rh-Identify"]) {
    localStorage.removeItem(key)
    document.cookie = `${key}=;Path=/;max-age=0`
    document.cookie = `${key}=;Path=/;Domain=.runninghub.cn;max-age=0`
  }
  localStorage.removeItem("userInfo")
}
