/// <reference path="../pb_data/types.d.ts" />
// pb_hooks/_rh_task_report.pb.js — 收益看板任务上报 (drop-in 回填, 老 app 用)
//
// 监听 aigc_tasks 表的创建/更新, 统一上报到 VibeX control
//   POST {VIBEX_CONTROL_URL}/api/app-task-index/upsert
// 这样老 app 不用改各自定制的路由, 丢这一个文件进 pb_hooks 即可补齐
// 收益看板的「API 调用/失败」。
//
// 与新模板里逐路由 reportTaskIndex 幂等共存: upsert 按 app:snapshot:task_id
// 定主键, 同一任务多次上报只更新同一行, 不会重复计数。
// fail-soft: 任何错误都吞掉, 绝不阻断 PB 保存。
// self-contained: 上报逻辑就地内联在每个回调内 (Goja 顶层 var 在回调内读不到)。

onRecordAfterCreateSuccess((e) => {
  try {
    var rec = e.record
    var base = ($os.getenv("VIBEX_CONTROL_URL") || "").replace(/\/+$/, "")
    var appId = $os.getenv("VIBEX_APP_ID")
    var taskId = rec && rec.getString("task_id")
    if (base && appId && taskId) {
      var headers = { "Content-Type": "application/json" }
      var tok = $os.getenv("VIBEX_TASK_INDEX_TOKEN")
      if (tok) headers.Authorization = "Bearer " + tok
      $http.send({
        url: base + "/api/app-task-index/upsert", method: "POST", headers: headers,
        body: JSON.stringify({
          app_id: appId, snapshot_id: $os.getenv("VIBEX_PUBLISH_SNAPSHOT_ID") || null,
          task_id: taskId, rh_user_id: rec.getString("rh_user_id") || null,
          rh_task_id: rec.getString("rh_task_id") || null,
          status: rec.getString("status") || "running",
          error_message: rec.getString("error_message") || null,
        }),
        timeout: 5,
      })
    }
  } catch (_) {}
  e.next()
}, "aigc_tasks")

onRecordAfterUpdateSuccess((e) => {
  try {
    var rec = e.record
    var base = ($os.getenv("VIBEX_CONTROL_URL") || "").replace(/\/+$/, "")
    var appId = $os.getenv("VIBEX_APP_ID")
    var taskId = rec && rec.getString("task_id")
    if (base && appId && taskId) {
      var headers = { "Content-Type": "application/json" }
      var tok = $os.getenv("VIBEX_TASK_INDEX_TOKEN")
      if (tok) headers.Authorization = "Bearer " + tok
      $http.send({
        url: base + "/api/app-task-index/upsert", method: "POST", headers: headers,
        body: JSON.stringify({
          app_id: appId, snapshot_id: $os.getenv("VIBEX_PUBLISH_SNAPSHOT_ID") || null,
          task_id: taskId, rh_user_id: rec.getString("rh_user_id") || null,
          rh_task_id: rec.getString("rh_task_id") || null,
          status: rec.getString("status") || "running",
          error_message: rec.getString("error_message") || null,
        }),
        timeout: 5,
      })
    }
  } catch (_) {}
  e.next()
}, "aigc_tasks")
