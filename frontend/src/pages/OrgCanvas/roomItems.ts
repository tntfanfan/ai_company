// AC item images mapped to each room type
// Imported from animal-island-ui/dist/items/
import item007 from "animal-island-ui/items/item-007.png" // 锤子 → 技术部
import item016 from "animal-island-ui/items/item-016.png" // 金铲 → 产品部
import item001 from "animal-island-ui/items/item-001.png" // 星形魔杖 → 设计部
import item014 from "animal-island-ui/items/item-014.png" // 放大镜 → AI研究院
import item010 from "animal-island-ui/items/item-010.png" // 浇水壶 → 运营部
import item029 from "animal-island-ui/items/item-029.png" // 背包 → 市场部
import item040 from "animal-island-ui/items/item-040.png" // 花盆 → 休息室
import item003 from "animal-island-ui/items/item-003.png" // 铁铲 → 数据分析
import item006 from "animal-island-ui/items/item-006.png" // 钓竿 → 用户研究
import item020 from "animal-island-ui/items/item-020.png" // 铃鼓 → 媒体工作室
import item009 from "animal-island-ui/items/item-009.png" // 梯子 → 培训教室
import item011 from "animal-island-ui/items/item-011.png" // 斧头 → 开放实验室
import item002 from "animal-island-ui/items/item-002.png" // 雨伞 → 户外宣传

import type { RoomType } from "./canvasTypes"

export const ROOM_ITEM_ICONS: Record<RoomType, string> = {
  engineering:   item007,
  product:       item016,
  design:        item001,
  ai_lab:        item014,
  ops:           item010,
  marketing:     item029,
  rest:          item040,
  data_analysis: item003,
  user_research: item006,
  media_studio:  item020,
  training:      item009,
  open_lab:      item011,
  outdoor_pr:    item002,
}
