import { pb, getPocketBaseUrl } from "./pb"
import { decodeRhToken, getRhAccessToken } from "./rhLogin"

export async function fileToDataUrl(f: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(f)
  })
}

export interface AigcOutput {
  url: string
  type: "image" | "video" | "audio" | "file"
}

export interface AigcResponse<T = unknown> {
  taskId: string
  task_id?: string
  rhTaskId?: string
  results: T[]
  outputs: AigcOutput[]
}

export async function callAigc<T = unknown>(path: string, body: unknown): Promise<AigcResponse<T>> {
  const base = getPocketBaseUrl()
  const url = `${base}${path.startsWith("/") ? path : "/" + path}`
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (pb.authStore.token) headers.Authorization = pb.authStore.token
  const rhToken = getRhAccessToken().replace(/^Bearer\s+/i, "")
  const rhPayload = decodeRhToken()
  if (rhToken) {
    headers["RH-TOKEN"] = rhToken
    headers["X-Rh-Token"] = rhToken
  }
  if (rhPayload?.sub) headers.userId = rhPayload.sub
  const username = rhPayload?.user_name || rhPayload?.username || rhPayload?.nickName || ""
  if (username) headers.username = username
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw Object.assign(new Error(`AIGC ${path} failed: HTTP ${res.status}`), {
      status: res.status,
      body: text,
    })
  }
  return (await res.json()) as AigcResponse<T>
}
