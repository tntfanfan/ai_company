import { CHAR_PROFILES } from "@/lib/characterData"

export type ProjectStatus = "running" | "completed"

export interface ActiveProject {
  id: string
  nodeId: string
  name: string
  roomType: string
  memberIds: string[]
  totalDuration: number  // seconds
  elapsed: number        // seconds
  score: number          // 0-100 predicted score
}

export interface CompletedProject {
  id: string
  name: string
  roomType: string
  memberIds: string[]
  score: number
  prestigeEarned: number
  completedAt: number
}

const PROJECT_NAMES: Record<string, string[]> = {
  // 技术部 / AI研究院 / 数据分析 / 开放实验室
  engineering: [
    "这个 bug 是玄学", "凌晨三点跑通了", "又在重构了", "API 接口对接中",
    "服务器又挂了", "代码 review 通过", "终于不报错了", "上线前最后一个bug",
    "把屎山优化了一下", "单元测试写完了", "CI/CD 终于绿了", "架构升级方案",
    "内存泄漏修复报告", "性能优化收尾", "技术债还了一点", "版本发布准备中",
  ],
  ai_lab: [
    "模型又过拟合了", "loss 终于收敛了", "数据集清洗完毕", "炼了三天的丹",
    "显存不够用", "换个更强的模型", "调参日记第七天", "实验结果出来了",
    "论文复现成功", "推理速度提升了", "微调效果还不错", "基准测试跑完了",
    "模型部署上线", "量化压缩方案", "多模态实验中", "搜索结果出来了",
  ],
  data_analysis: [
    "数据清洗报告", "发现了个规律", "异常值太多了", "报表做了三版",
    "数据管道搭好了", "用户画像分析", "留存率下降了", "A/B测试结果",
    "漏斗分析完成", "数据可视化方案", "指标定义对齐", "周报数据汇总",
    "趋势预测出来了", "埋点方案评审", "日活突破记录", "同比环比分析",
  ],
  open_lab: [
    "前沿论文调研", "颠覆性想法验证", "最新技术预研", "跨模态融合实验",
    "精英团队攻关", "无人区探索中", "发现新思路了", "技术路线规划",
    "原型机跑通了", "专利申请准备", "行业壁垒突破", "下一代方案孵化",
  ],
  // 设计部 / 媒体工作室 / 市场部
  design: [
    "甲方说再改改", "配色改了第八稿", "这次总监说好看", "UI规范文档更新",
    "交互动效定稿", "字体授权买了", "设计系统扩展", "原型图评审通过",
    "插画风格探索", "图标库更新了", "暗黑模式适配", "响应式布局完成",
    "品牌形象升级", "Banner 设计出炉", "视觉规范手册", "组件库整理完毕",
  ],
  media_studio: [
    "剪辑到凌晨了", "BGM 版权搞定", "素材终于够用了", "封面出来效果不错",
    "直播间布置好了", "字幕校对完成", "这条视频要爆了", "拍摄现场很混乱",
    "后期特效加完", "分镜头脚本确认", "短片上线了", "账号粉丝涨了",
    "弹幕互动很活跃", "剪出了感觉", "拍了整整一天", "剪辑包出来了",
  ],
  marketing: [
    "文案改了好多遍", "广告投放跑量中", "ROI 比上周好", "品牌曝光翻倍",
    "爆款内容出炉", "推广素材定稿", "合作KOL谈成了", "活动策划第三稿",
    "转化率提升了", "用户口碑收集", "竞品分析报告", "市场份额扩大了",
    "冲榜计划启动", "联名活动签约", "品效合一方案", "发布会物料就位",
  ],
  // 运营部 / 用户研究所 / 产品部
  ops: [
    "用户又来催了", "今天涨了一百粉", "社群活跃度在涨", "活动策划改第七稿",
    "私信没回完", "凌晨还在处理投诉", "用户自发传播了", "运营报告整理中",
    "促销活动搞定", "老用户回流了", "召回方案奏效", "周报提交完毕",
    "内容日历排好了", "社区规则更新", "客服培训完成", "用户满意度提升",
  ],
  user_research: [
    "用户访谈约好了", "调研问卷发出去了", "用户说看不懂", "终于明白用户痛点",
    "焦点小组结束了", "洞察报告输出中", "用户行为路径分析", "可用性测试完成",
    "需求文档整理好", "用户反馈汇总", "产品共创会开完", "调研样本够了",
    "需求挖掘报告", "满意度调研完成", "体验地图更新", "用户故事梳理",
  ],
  product: [
    "需求评审通过了", "PRD 写完了", "和研发对齐完毕", "路线图更新了",
    "功能砍了一半", "用户故事拆解", "验收测试过了", "迭代排期确认",
    "版本上线了", "埋点方案写完", "优先级重新排了", "竞品功能拆解",
    "产品目标对齐", "OKR 复盘完成", "灰度放量中", "功能打磨完毕",
  ],
  // 培训教室
  training: [
    "内训课程录完了", "新人培训结束", "导师制度跑通了", "学习资料更新",
    "测验通过率不错", "知识库整理好了", "月度技能分享", "试用期考核完成",
    "外部讲师邀请到了", "培训效果评估", "晋升体系优化", "专项训练营结束",
  ],
  // 户外宣传部
  outdoor_pr: [
    "今天发传单了", "地铁广告位谈妥了", "现场人气不错", "品牌曝光数新高",
    "路边活动搭建好了", "商圈巡演结束", "扫码率超预期", "街头物料设计好了",
    "联名快闪活动", "户外大屏上线了", "路演效果炸裂", "线下用户转化了",
    "采样活动完成", "社区推广有反应", "展位搭建成功", "开业活动策划完毕",
  ],
  // 通用兜底
  general: [
    "综合产出报告", "团队协作方案", "内部沉淀文档", "周会纪要整理完",
    "跨部门协作完成", "这周终于收尾了", "项目复盘结束", "又开了三小时会",
    "整体进度正常", "大家都很拼命", "任务清单清零了", "月度目标达成",
  ],
  rest: [],
}

let projectCounter = 1

export function generateProjectName(roomType: string): string {
  const typeMap: Record<string, string> = {
    engineering: "engineering", ai_lab: "ai_lab", data_analysis: "data_analysis", open_lab: "open_lab",
    design: "design", media_studio: "media_studio", marketing: "marketing",
    ops: "ops", user_research: "user_research", product: "product",
    training: "training", outdoor_pr: "outdoor_pr",
  }
  const key = typeMap[roomType] ?? "general"
  const names = PROJECT_NAMES[key] ?? PROJECT_NAMES.general
  const base = names[Math.floor(Math.random() * names.length)] ?? "项目"
  return `${base} #${projectCounter++}`
}

export function calcProjectDuration(memberIds: string[], _roomType: string): number {
  if (memberIds.length === 0) return 60
  // 技术力 + 学习力 越高，完成越快。基础 60s，最快 20s
  const avgSpeed = memberIds.reduce((sum, id) => {
    const p = CHAR_PROFILES[id]
    if (!p) return sum + 5
    return sum + (p.stats.tech + p.stats.learning) / 2
  }, 0) / memberIds.length
  return Math.max(20, Math.round(60 - avgSpeed * 3))
}

export function calcProjectScore(memberIds: string[], roomType: string): number {
  if (memberIds.length === 0) return 40
  const avgStat = memberIds.reduce((sum, id) => {
    const p = CHAR_PROFILES[id]
    if (!p) return sum + 50
    // Map to new 5-stat system
    const primary = roomType === "design" || roomType === "media_studio" || roomType === "marketing"
      ? (p.stats.creativity ?? 0)
      : roomType === "engineering" || roomType === "ai_lab" || roomType === "data_analysis" || roomType === "open_lab"
      ? (p.stats.tech ?? 0)
      : roomType === "ops" || roomType === "user_research" || roomType === "product"
      ? (p.stats.service ?? 0)
      : roomType === "training"
      ? (p.stats.learning ?? 0)
      : ((p.stats.tech ?? 0) + (p.stats.creativity ?? 0)) / 2
    // Normalize from 0-1000 scale to ~0-100
    const normalized = (primary / 1000) * 100
    return sum + normalized * 0.8
  }, 0) / memberIds.length
  const teamBonus = memberIds.length > 1 ? memberIds.length * 3 : 0
  const random = Math.round(Math.random() * 15)
  return Math.min(100, Math.round(avgStat + teamBonus + random))
}

export function scoreLabel(score: number): { label: string; color: string } {
  if (score >= 90) return { label: "传世经典", color: "hsl(38 95% 50%)" }
  if (score >= 80) return { label: "行业标杆", color: "hsl(280 70% 55%)" }
  if (score >= 70) return { label: "优秀作品", color: "hsl(217 82% 52%)" }
  if (score >= 55) return { label: "合格产出", color: "hsl(142 55% 42%)" }
  return { label: "有待改进", color: "hsl(215 14% 50%)" }
}

export function calcPrestigeBurst(score: number, roomType: string): number {
  const multiplier = roomType === "ai_lab" ? 4 : roomType === "engineering" ? 3 : 2
  return Math.round(score * multiplier)
}
