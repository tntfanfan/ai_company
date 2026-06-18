/// <reference path="../pb_data/types.d.ts" />

// 自动建表: card_saves —— 玩家挂机存档
// 字段: rh_user_id (text, indexed), payload (text, big), updated_at (text)
// 公开 CRUD: 前端按 rh_user_id 自隔离, 不依赖 PB rules.

onBootstrap((e) => {
  e.next()
  try {
    var existing = null
    try {
      existing = $app.findCollectionByNameOrId("card_saves")
    } catch (_) {
      existing = null
    }
    if (existing) {
      // 已存在但 rules 是 null 时升级成空字符串(公开)
      var dirty = false
      if (existing.listRule == null) { existing.listRule = ""; dirty = true }
      if (existing.viewRule == null) { existing.viewRule = ""; dirty = true }
      if (existing.createRule == null) { existing.createRule = ""; dirty = true }
      if (existing.updateRule == null) { existing.updateRule = ""; dirty = true }
      if (existing.deleteRule == null) { existing.deleteRule = ""; dirty = true }
      if (dirty) {
        $app.save(existing)
        console.log("[card_saves] rules upgraded to public")
      }
      return
    }

    var col = new Collection({ type: "base", name: "card_saves" })
    col.listRule = ""
    col.viewRule = ""
    col.createRule = ""
    col.updateRule = ""
    col.deleteRule = ""

    // PB 0.38: 用 col.fields.add(new Field(...)) 而不是构造器里塞 fields 数组
    col.fields.add(new Field({ name: "rh_user_id", type: "text", required: true, max: 64 }))
    col.fields.add(new Field({ name: "payload", type: "text", required: false, max: 65535 }))
    col.fields.add(new Field({ name: "updated_at", type: "text", required: false, max: 64 }))

    col.indexes = ["CREATE UNIQUE INDEX idx_card_saves_rh_user_id ON card_saves (rh_user_id)"]

    $app.save(col)
    console.log("[card_saves] collection created with fields + public rules")
  } catch (err) {
    console.log("[card_saves] bootstrap error:", String(err && err.message ? err.message : err))
  }
})
