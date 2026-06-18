import PocketBase from "pocketbase"

// 浏览器侧用 VibeX 路径推 __pb 代理前缀; 本地直跑 dev (无 app-preview 前缀)时 fallback 到 /__pb
export function getPocketBaseUrl(): string {
  if (typeof window === "undefined") return "/__pb"
  const m = window.location.pathname.match(/^\/(?:app-preview|p)\/app-[0-9a-f]{32}(?=\/|$)/)
  return m ? `${m[0]}/__pb` : "/__pb"
}

export const pb = new PocketBase(getPocketBaseUrl())

pb.authStore.onChange(() => {
  // hook for UI updates; 业务代码按需订阅
}, true)
