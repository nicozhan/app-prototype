/**
 * Notification Center · 系统消息（PRD 6.4 / 9.4 / 9.5）
 *
 * 原型边界：接收人解析按 USERS 简化模拟，不实现真实租户角色权限体系；
 * 发布后为每位接收人写入独立的 UNREAD 用户通知记录（PRD 8.2 / SM-006 / SM-007），
 * 并生成一条通知主记录回流到 9.2 通知列表，形成发布闭环。
 */
import {
  USERS, loadStatusMap, saveStatusMap,
  loadPublishedNotifications, savePublishedNotifications,
  type Level, type NotificationRecord,
} from "./notifications"

export type MessageType = "公告" | "维护通知" | "产品更新" | "运营通知"
export type Audience = "ALL" | "TENANTS"

export type SystemMessage = {
  id: string
  title: string
  messageType: MessageType
  level: Level
  audience: Audience
  tenants: string[]
  body: string
  publisher: string
  createdAt: string
  publishedAt: string | null
  status: "DRAFT" | "PUBLISHED"
  recipientCount: number
}

export type MessageDraft = {
  title: string
  messageType: MessageType
  level: Level
  audience: Audience
  tenants: string[]
  body: string
}

export const MESSAGE_TYPES: MessageType[] = ["公告", "维护通知", "产品更新", "运营通知"]
export const LEVELS: Level[] = ["L1", "L2", "L3"]
export const TENANTS = ["ABC Operator", "Bangkok Retail", "Metro Vending", "Central Plaza F&B"]
export const PUBLISHER = "Platform Admin"

export const LEVEL_HINT: Record<Level, string> = {
  L1: "重要 / 紧急 · 影响平台使用的重大维护或重要政策变更",
  L2: "重要 · 功能调整、业务规则变更、重要产品更新",
  L3: "一般 · 常规公告、一般产品资讯",
}

const SEED: SystemMessage[] = [
  {
    id: "SM-20261224-002", title: "平台维护通知：12/26 02:00–04:00",
    messageType: "维护通知", level: "L1", audience: "ALL", tenants: [],
    body: "为提升订单与设备数据同步稳定性，平台将于 2026-12-26 02:00–04:00 (GMT+8) 进行例行维护。",
    publisher: PUBLISHER, createdAt: "2026-12-24T09:05:00+08:00", publishedAt: "2026-12-24 09:05",
    status: "PUBLISHED", recipientCount: 2,
  },
  {
    id: "SM-20261223-001", title: "新版本功能更新公告",
    messageType: "产品更新", level: "L2", audience: "ALL", tenants: [],
    body: "补货流程支持按货道快捷录入，报表新增点位原料销量统计，设备远程操作拆分为独立页面。",
    publisher: PUBLISHER, createdAt: "2026-12-23T16:00:00+08:00", publishedAt: "2026-12-23 16:00",
    status: "PUBLISHED", recipientCount: 2,
  },
  {
    id: "SM-20261222-001", title: "12 月运营数据填报说明",
    messageType: "运营通知", level: "L3", audience: "TENANTS", tenants: ["ABC Operator"],
    body: "请在 12/28 18:00 前于「报表与分析」中确认点位与商品维度数据。",
    publisher: PUBLISHER, createdAt: "2026-12-22T15:30:00+08:00", publishedAt: "2026-12-22 15:30",
    status: "PUBLISHED", recipientCount: 1,
  },
  {
    id: "SM-20261221-001", title: "平台服务条款更新说明",
    messageType: "公告", level: "L3", audience: "ALL", tenants: [],
    body: "平台服务条款第 4.2 节关于业务数据留存周期的表述已更新，留存策略本身不变。",
    publisher: PUBLISHER, createdAt: "2026-12-21T16:45:00+08:00", publishedAt: "2026-12-21 16:45",
    status: "PUBLISHED", recipientCount: 2,
  },
]

const MESSAGES_KEY = "nc:system-messages"
const RECIPIENT_KEY = "nc:recipient-records"

export function loadMessages(): SystemMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY)
    return raw ? (JSON.parse(raw) as SystemMessage[]) : SEED
  } catch {
    return SEED
  }
}

function saveMessages(list: SystemMessage[]): void {
  try { localStorage.setItem(MESSAGES_KEY, JSON.stringify(list)) } catch { /* 忽略 */ }
}

export function loadRecipientRecords(): { userId: string; notificationId: string; readStatus: string }[] {
  try {
    const raw = localStorage.getItem(RECIPIENT_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function pad(n: number): string { return String(n).padStart(2, "0") }

function stamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

export function audienceLabel(msg: SystemMessage): string {
  return msg.audience === "ALL" ? "全平台租户" : `指定租户 · ${msg.tenants.join("、")}`
}

/** SM-002～008：发布，并在接收范围内为每位用户创建独立 UNREAD 记录 */
export function publishMessage(draft: MessageDraft): {
  message: SystemMessage
  notification: NotificationRecord
  recipients: number
} {
  const recipients = USERS.filter(
    (u) => draft.audience === "ALL" || draft.tenants.includes(u.tenantId)
  )
  // PRD 10：系统消息发布范围内无有效用户 → 阻止发布
  if (recipients.length === 0) throw new Error("没有符合接收范围的用户")

  const now = new Date()
  const seq = String(loadPublishedNotifications().length + 3).padStart(3, "0")
  const messageId = `SM-${dateKey(now)}-${seq}`
  const notificationId = `NT-PUB-${dateKey(now)}-${seq}`

  const message: SystemMessage = {
    id: messageId,
    title: draft.title.trim(),
    messageType: draft.messageType,
    level: draft.level,
    audience: draft.audience,
    tenants: draft.audience === "ALL" ? [] : draft.tenants,
    body: draft.body.trim(),
    publisher: PUBLISHER, // SM-008：记录当前登录管理员
    createdAt: now.toISOString(),
    publishedAt: stamp(now), // SM-008：发布时间
    status: "PUBLISHED",
    recipientCount: recipients.length,
  }
  saveMessages([message, ...loadMessages()])

  const notification: NotificationRecord = {
    id: notificationId,
    tenantId: draft.audience === "ALL" ? "PLATFORM" : draft.tenants[0],
    sourceType: "SYSTEM_MESSAGE",
    sourceId: messageId,
    category: draft.messageType,
    level: draft.level,
    title: message.title,
    summary: message.body.length > 60 ? `${message.body.slice(0, 60)}…` : message.body,
    createdAt: now.toISOString(),
    timeLabel: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    deepLink: `/system-messages/${messageId}`,
    source: "系统消息",
    messageType: draft.messageType,
    audience: audienceLabel(message),
    publisher: PUBLISHER,
    publishedAt: stamp(now),
    body: message.body,
    initialStatus: "UNREAD",
  }
  savePublishedNotifications([notification, ...loadPublishedNotifications()])

  // PRD 8.2 / SM-006：一条主记录对应多条用户通知记录，阅读状态按 user_id 独立
  recipients.forEach((u) => {
    saveStatusMap(u.id, { ...loadStatusMap(u.id), [notificationId]: "UNREAD" })
  })
  const records = [
    ...recipients.map((u) => ({ userId: u.id, notificationId, readStatus: "UNREAD" })),
    ...loadRecipientRecords(),
  ]
  try { localStorage.setItem(RECIPIENT_KEY, JSON.stringify(records)) } catch { /* 忽略 */ }

  return { message, notification, recipients: recipients.length }
}
