// pb_hooks/_rh_aigc.pb.js
//
// RunningHub AIGC 共享 lib. 详见 .claude/skills/rh-aigc-integration/SKILL.md
//
// 加载顺序: PocketBase 按字母序加载 pb_hooks/*.pb.js, 下划线打头的最先加载.
// 业务路由 (aigc.pb.js / home.pb.js 等) 通过 $app.store().get("rhAigc") 拿 helper.
//
// 严禁拷贝这个文件后修改函数名 / 函数签名, 这样会让其他依赖此 lib 的业务路由失效.

;(function registerRhAigc() {
  // ---------- base64 ----------

  function base64ToBytes(s) {
    if (typeof s !== "string") return []
    s = s.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/")
    while (s.length % 4) s += "="
    var ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    var out = []
    for (var i = 0; i < s.length; i += 4) {
      var c3 = s.charAt(i + 2)
      var c4 = s.charAt(i + 3)
      var a = ALPHA.indexOf(s.charAt(i))
      var b = ALPHA.indexOf(s.charAt(i + 1))
      var c = c3 === "=" ? 0 : ALPHA.indexOf(c3)
      var d = c4 === "=" ? 0 : ALPHA.indexOf(c4)
      if (a < 0 || b < 0 || c < 0 || d < 0) continue
      var n = ((a & 0x3f) << 18) | ((b & 0x3f) << 12) | ((c & 0x3f) << 6) | (d & 0x3f)
      out.push((n >> 16) & 0xff)
      if (c3 !== "=") out.push((n >> 8) & 0xff)
      if (c4 !== "=") out.push(n & 0xff)
    }
    return out
  }

  // ---------- 通用 ----------

  function nowMs() {
    return new Date().getTime()
  }

  function rhHeaders(key) {
    return { Authorization: "Bearer " + key, "Content-Type": "application/json" }
  }

  function responseText(res) {
    if (!res) return ""
    if (typeof res.raw === "string" && res.raw) return res.raw
    if (typeof res.body === "string" && res.body) return res.body
    if (res.json) {
      try { return JSON.stringify(res.json) } catch (_) {}
    }
    return ""
  }

  function responseJson(res) {
    if (!res) return null
    if (res.json && typeof res.json === "object") return res.json
    var raw = responseText(res)
    if (!raw) return null
    try { return JSON.parse(raw) } catch (_) { return null }
  }

  // Goja 同步阻塞 sleep (PB 单 worker 时会卡其他请求, AIGC 中转能接受)
  function sleepMs(ms) {
    var end = nowMs() + ms
    while (nowMs() < end) { /* spin */ }
  }

  // ---------- 标准模型: submit + poll ----------

  function rhSubmit(endpoint, payload, key) {
    var res = $http.send({
      url: "https://www.runninghub.cn" + endpoint,
      method: "POST",
      headers: rhHeaders(key),
      body: JSON.stringify(payload),
      timeout: 30,
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw new Error("rhSubmit HTTP " + res.statusCode + " " + responseText(res))
    }
    var j = responseJson(res)
    if (!j) throw new Error("rhSubmit bad JSON: " + responseText(res))
    if (!j.taskId) throw new Error("rhSubmit no taskId: " + responseText(res))
    return j.taskId
  }

  function rhPoll(taskId, key, opts) {
    opts = opts || {}
    var interval = opts.pollIntervalMs || 2500
    var timeout = opts.pollTimeoutMs || 600000
    var deadline = nowMs() + timeout
    while (nowMs() < deadline) {
      var res = $http.send({
        url: "https://www.runninghub.cn/openapi/v2/query",
        method: "POST",
        headers: rhHeaders(key),
        body: JSON.stringify({ taskId: taskId }),
        timeout: 30,
      })
      if (res.statusCode >= 200 && res.statusCode < 300) {
        var j = responseJson(res)
        if (!j) throw new Error("rhPoll bad JSON: " + responseText(res))
        if (j.status === "SUCCESS") return j.results || []
        if (j.status === "FAILED" || j.status === "CANCEL") {
          throw new Error("rhPoll failed: " + (j.errorMessage || j.errorCode || "unknown"))
        }
      }
      sleepMs(interval)
    }
    throw new Error("rhPoll timeout after " + timeout + "ms, taskId=" + taskId)
  }

  // ---------- RH AI 应用: 上传 + submit + poll outputs ----------

  function uploadFileType(fileTypeOrOpts) {
    if (typeof fileTypeOrOpts === "string" && fileTypeOrOpts) return fileTypeOrOpts
    if (fileTypeOrOpts && fileTypeOrOpts.fileType) return String(fileTypeOrOpts.fileType)
    return "image"
  }

  function rhUploadData(b64DataUrl, filename, key, fileTypeOrOpts) {
    var bytes = base64ToBytes(b64DataUrl)
    if (!bytes.length) throw new Error("rhUpload: empty bytes")
    var fd = new FormData()
    fd.append("apiKey", key)
    fd.append("fileType", uploadFileType(fileTypeOrOpts))
    fd.append("file", $filesystem.fileFromBytes(bytes, filename || "image.png"))
    var res = $http.send({
      url: "https://www.runninghub.cn/openapi/v2/media/upload/binary",
      method: "POST",
      headers: { Authorization: "Bearer " + key },
      body: fd,
      timeout: 60,
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw new Error("rhUpload HTTP " + res.statusCode + " " + responseText(res))
    }
    var j = responseJson(res)
    if (!j || j.code !== 0 || !j.data) {
      throw new Error("rhUpload bad response: " + responseText(res))
    }
    return j.data
  }

  function rhUpload(b64DataUrl, filename, key, fileTypeOrOpts) {
    var data = rhUploadData(b64DataUrl, filename, key, fileTypeOrOpts)
    if (!data.download_url) throw new Error("rhUpload no download_url: bad response")
    return data.download_url
  }

  function rhUploadForAiApp(b64DataUrl, filename, key, fileTypeOrOpts) {
    var data = rhUploadData(b64DataUrl, filename, key, fileTypeOrOpts)
    if (!data.fileName) throw new Error("rhUpload no fileName: bad response")
    return data.fileName
  }

  function rhAiAppSubmit(payload, key, vibexAppId) {
    payload = payload || {}
    payload.apiKey = key
    payload.appCode = "vibex"
    if (vibexAppId) payload.vibexAppId = vibexAppId
    var res = $http.send({
      url: "https://www.runninghub.cn/task/openapi/ai-app/run",
      method: "POST",
      headers: rhHeaders(key),
      body: JSON.stringify(payload),
      timeout: 30,
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw new Error("rhAiAppSubmit HTTP " + res.statusCode + " " + responseText(res))
    }
    var j = responseJson(res)
    if (!j) throw new Error("rhAiAppSubmit bad JSON: " + responseText(res))
    if (j.code !== 0) throw new Error("rhAiAppSubmit code=" + j.code + " " + responseText(res))
    var tips = j.data && j.data.promptTips
    if (tips) {
      try {
        var p = JSON.parse(tips)
        if (p.node_errors && Object.keys(p.node_errors).length) {
          throw new Error("rhAiAppSubmit node errors: " + JSON.stringify(p.node_errors))
        }
      } catch (e) {
        if (String(e).indexOf("node errors") !== -1) throw e
      }
    }
    var tid = j.data && j.data.taskId
    if (!tid) throw new Error("rhAiAppSubmit no taskId: " + responseText(res))
    return tid
  }

  function rhAiAppPollOutputs(taskId, key, opts) {
    opts = opts || {}
    var interval = opts.pollIntervalMs || 5000
    var timeout = opts.pollTimeoutMs || 1800000
    var deadline = nowMs() + timeout
    while (nowMs() < deadline) {
      var res = $http.send({
        url: "https://www.runninghub.cn/task/openapi/outputs",
        method: "POST",
        headers: rhHeaders(key),
        body: JSON.stringify({ apiKey: key, taskId: taskId }),
        timeout: 30,
      })
      if (res.statusCode >= 200 && res.statusCode < 300) {
        var j = responseJson(res)
        if (!j) throw new Error("rhAiAppPoll bad JSON: " + responseText(res))
        if (j.code === 0 && Array.isArray(j.data) && j.data.length) return j.data
        if (j.code === 805) {
          var fr = j.data && j.data.failedReason
          var msg = fr
            ? ((fr.node_name || fr.node_id || "node") + ": " + (fr.exception_message || fr.exception_type || "failed"))
            : (j.msg || "unknown")
          throw new Error("rhAiAppPoll failed: " + msg + ", taskId=" + taskId)
        }
        // 804=pending, 813=processing — 继续等
        if (j.code !== 0 && j.code !== 804 && j.code !== 813) {
          throw new Error("rhAiAppPoll unknown code=" + j.code + " " + responseText(res))
        }
      }
      sleepMs(interval)
    }
    throw new Error("rhAiAppPoll timeout after " + timeout + "ms, taskId=" + taskId)
  }

  // ---------- 输出 URL 标准化 ----------

  function normalizeOutputUrl(url) {
    if (!url || typeof url !== "string") return url
    if (!/^https?:\/\//.test(url)) return url
    if (url.indexOf(".cos.") === -1 || url.indexOf(".myqcloud.com") === -1) return url
    return url.replace(/^https?:\/\/[^/]+/, "https://rh-images.xiaoyaoyou.com")
  }

  function normalizeAiAppOutputs(items) {
    return (items || []).map(function (r) {
      var url = normalizeOutputUrl(r.fileUrl || r.url || r.outputUrl)
      var ft = String(r.fileType || "").toLowerCase()
      var type = "file"
      if (/png|jpg|jpeg|webp|gif/.test(ft) || /\.(png|jpg|jpeg|webp|gif)(\?|$)/.test(url || "")) type = "image"
      else if (/mp4|mov|webm/.test(ft) || /\.(mp4|mov|webm)(\?|$)/.test(url || "")) type = "video"
      else if (/mp3|wav|m4a|aac/.test(ft) || /\.(mp3|wav|m4a|aac)(\?|$)/.test(url || "")) type = "audio"
      return { type: type, url: url, fileType: r.fileType, nodeId: r.nodeId, raw: r }
    })
  }

  function extractOutputs(results) {
    return (results || []).map(function (r) {
      return normalizeOutputUrl(r.url || r.outputUrl || r.fileUrl || r.text || r.content || r.output)
    }).filter(Boolean)
  }

  // ---------- VibeX task records ----------

  function newTaskId(prefix) {
    prefix = prefix || "task"
    return prefix + "-" + nowMs() + "-" + Math.random().toString(16).slice(2, 10)
  }

  function jwtPayload(token) {
    if (!token || typeof token !== "string") return null
    var parts = token.split(".")
    if (parts.length < 2) return null
    var s = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    while (s.length % 4) s += "="
    var bytes = base64ToBytes(s)
    if (!bytes.length) return null
    var raw = ""
    for (var i = 0; i < bytes.length; i++) raw += String.fromCharCode(bytes[i])
    try {
      return JSON.parse(decodeURIComponent(escape(raw)))
    } catch (_) {
      try { return JSON.parse(raw) } catch (_) { return null }
    }
  }

  function rhTokenFromRequest(e) {
    try {
      var h = e.requestInfo().headers || {}
      return h["X-Rh-Token"] || h["x-rh-token"] || h["x_rh_token"] || h["Rh-Token"] || h["rh-token"] || h["rh_token"] || ""
    } catch (_) {
      return ""
    }
  }

  function rhUserIdFromRequest(e) {
    try {
      var h = e.requestInfo().headers || {}
      var direct = h["X-Rh-User-Id"] || h["x-rh-user-id"] || h["x_rh_user_id"] ||
        h["userId"] || h["userid"] || h["user_id"] || h["User-Id"] || h["user-id"] || ""
      if (direct) return String(direct)
    } catch (_) {}
    var payload = jwtPayload(rhTokenFromRequest(e))
    if (!payload) return null
    return payload.sub || payload.userId || payload.user_id ? String(payload.sub || payload.userId || payload.user_id) : null
  }

  function readRhApiKey(e) {
    try {
      var h = e.requestInfo().headers || {}
      var key = h["x_rh_api_key"] || h["x-rh-api-key"] || h["x_rh_api_key"] || ""
      if (key) return String(key)
    } catch (_) {}
    return $os.getenv("RH_API_KEY") || ""
  }

  function saveAigcTask(fields) {
    fields = fields || {}
    var coll = $app.findCollectionByNameOrId("aigc_tasks")
    var rec = null
    try {
      rec = $app.findFirstRecordByFilter("aigc_tasks", 'task_id = "' + String(fields.task_id).replace(/"/g, '\\"') + '"')
    } catch (_) {}
    if (!rec) rec = new Record(coll)
    var names = ["task_id", "rh_user_id", "rh_task_id", "prompt", "status", "result_url", "error_message"]
    for (var i = 0; i < names.length; i++) {
      var name = names[i]
      if (Object.prototype.hasOwnProperty.call(fields, name)) rec.set(name, fields[name] == null ? "" : fields[name])
    }
    $app.save(rec)
    return rec
  }

  function reportTaskIndex(fields) {
    fields = fields || {}
    var base = ($os.getenv("VIBEX_CONTROL_URL") || "").replace(/\/+$/, "")
    var appId = fields.app_id || $os.getenv("VIBEX_APP_ID")
    if (!base || !appId || !fields.task_id) return false
    var body = {
      app_id: appId,
      snapshot_id: fields.snapshot_id || $os.getenv("VIBEX_PUBLISH_SNAPSHOT_ID") || null,
      task_id: String(fields.task_id),
      rh_user_id: fields.rh_user_id || null,
      rh_task_id: fields.rh_task_id || null,
      status: fields.status || "running",
      error_message: fields.error_message || null,
    }
    var headers = { "Content-Type": "application/json" }
    var token = $os.getenv("VIBEX_TASK_INDEX_TOKEN")
    if (token) headers.Authorization = "Bearer " + token
    try {
      var res = $http.send({
        url: base + "/api/app-task-index/upsert",
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
        timeout: 10,
      })
      if (res.statusCode < 200 || res.statusCode >= 300) {
        try { $app.logger().warn("task index report failed: HTTP " + res.statusCode + " " + responseText(res)) } catch (_) {}
        return false
      }
      return true
    } catch (err) {
      try { $app.logger().warn("task index report failed: " + String(err)) } catch (_) {}
      return false
    }
  }

  // ---------- 路由错误兜底 ----------
  // 业务路由用法:
  //   routerAdd("POST", "/api/aigc/foo", aigc.safeRoute(function (e) { ... }))
  // 任何抛出的 error 会被转成 e.json(500, {error, message}), 不让 PB 包成 generic 4xx.
  function safeRoute(handler) {
    return function (e) {
      try {
        return handler(e)
      } catch (err) {
        var msg = (err && err.message) || String(err)
        try { $app.logger().error("aigc route error: " + msg) } catch (_) {}
        return e.json(500, { error: "aigc_error", message: msg, fingerprint: msg.slice(0, 80) })
      }
    }
  }

  // ---------- 注册到全局 ----------
  $app.store().set("rhAigc", {
    base64ToBytes: base64ToBytes,
    rhHeaders: rhHeaders,
    sleepMs: sleepMs,
    rhSubmit: rhSubmit,
    rhPoll: rhPoll,
    rhUpload: rhUpload,
    rhUploadForAiApp: rhUploadForAiApp,
    rhAiAppSubmit: rhAiAppSubmit,
    rhAiAppPollOutputs: rhAiAppPollOutputs,
    normalizeOutputUrl: normalizeOutputUrl,
    normalizeAiAppOutputs: normalizeAiAppOutputs,
    extractOutputs: extractOutputs,
    newTaskId: newTaskId,
    jwtPayload: jwtPayload,
    readRhApiKey: readRhApiKey,
    rhTokenFromRequest: rhTokenFromRequest,
    rhUserIdFromRequest: rhUserIdFromRequest,
    saveAigcTask: saveAigcTask,
    reportTaskIndex: reportTaskIndex,
    safeRoute: safeRoute,
  })
})()
