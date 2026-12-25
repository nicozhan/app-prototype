/**
 * Notification Center · P0 mock data
 *
 * 对齐 PRD 8.1「通知主记录」与 8.2「用户通知记录」：
 * - NotificationRecord = 通知主记录（全局唯一，不保存阅读状态）
 * - 阅读状态按 user_id 独立保存在 RecipientNotification 映射中，
 *   原型用 localStorage 模拟服务端共享状态，禁止在主记录上写 read_status。
 *
 * 本文件仅用于原型演示，不实现权限体系、告警/工单状态机、机器侧过滤与平台去重。
 */

export type SourceType = "ALERT" | "WORK_ORDER" | "SYSTEM_MESSAGE"
export type Level = "L1" | "L2" | "L3"
export type ReadStatus = "NEW" | "UNREAD" | "READ"

export type NotificationRecord = {
  /** 8.1 notification_id */
  id: string
  /** 8.1 tenant_id；平台级消息用 PLATFORM 标识 */
  tenantId: string
  /** 8.1 source_type */
  sourceType: SourceType
  /** 8.1 source_id；关联原告警 / 工单 / 系统消息 */
  sourceId: string
  /** 8.1 category */
  category: string
  /** 8.1 level；告警与工单继承原模块等级 */
  level: Level
  title: string
  summary: string
  /** 8.1 created_at；列表按此字段倒序（NC-011） */
  createdAt: string
  timeLabel: string
  /** 8.1 deep_link */
  deepLink: string
  /** 8.1 dedup_key；告警事件去重标识 */
  dedupKey?: string
  /** 来源模块，用于列表展示（NC-006） */
  source: string
  machine?: string
  site?: string
  alertTime?: string
  workOrder?: string
  messageType?: string
  audience?: string
  publisher?: string
  publishedAt?: string
  body?: string
  /** 首屏演示用的初始用户通知状态 */
  initialStatus: ReadStatus
}

/** 8.2 用户通知记录：一条主记录可对应多条用户记录 */
export type RecipientNotification = {
  recipientNotificationId: string
  notificationId: string
  userId: string
  tenantId: string
  readStatus: ReadStatus
  deliveredAt: string | null
  readAt: string | null
}

export type DemoUser = {
  id: string
  label: string
  tenantId: string
}

export const USERS: DemoUser[] = [
  { id: "u-admin", label: "租户 Admin", tenantId: "ABC Operator" },
  { id: "u-root", label: "Platform Root", tenantId: "PLATFORM" },
]

export const TYPE_LABELS: Record<SourceType, string> = {
  ALERT: "告警",
  WORK_ORDER: "工单",
  SYSTEM_MESSAGE: "系统消息",
}

export const STATUS_LABELS: Record<ReadStatus, string> = {
  NEW: "新建",
  UNREAD: "未读",
  READ: "已读",
}

const RAW = [
  {
    id: "NT-20261224-015", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261224-0088", category: "系统级告警", level: "L1",
    title: "设备离线", summary: "设备已离线，请进入告警详情查看设备状态及处理信息。",
    createdAt: "2026-12-24T10:32:00+08:00", timeLabel: "10:32",
    deepLink: "/alerts/AL-20261224-0088",
    dedupKey: "ABC Operator|VS-000123|A-OFFLINE|ep-20261224-01",
    source: "告警中心", machine: "VS-000123", site: "Singapore",
    alertTime: "2026-12-24 10:30", initialStatus: "UNREAD",
  },
  {
    id: "NT-20261224-014", tenantId: "ABC Operator", sourceType: "WORK_ORDER",
    sourceId: "WO-20261224-001", category: "工单通知", level: "L2",
    title: "新工单已分配给你", summary: "地铁站售卖机 VM-3001 货道异常排查工单已分配。",
    createdAt: "2026-12-24T09:45:00+08:00", timeLabel: "09:45",
    deepLink: "/work-orders/WO-20261224-001",
    source: "工单中心", workOrder: "WO-20261224-001", initialStatus: "UNREAD",
  },
  {
    id: "NT-20261224-013", tenantId: "PLATFORM", sourceType: "SYSTEM_MESSAGE",
    sourceId: "SM-20261224-002", category: "维护通知", level: "L1",
    title: "平台维护通知：12/26 02:00–04:00", summary: "订单与设备数据同步服务将进行例行维护，期间后台短时只读。",
    createdAt: "2026-12-24T09:10:00+08:00", timeLabel: "09:10",
    deepLink: "/system-messages/SM-20261224-002",
    source: "系统消息", messageType: "维护通知", audience: "全平台租户",
    publisher: "Platform Admin", publishedAt: "2026-12-24 09:05",
    body: "为提升订单与设备数据同步稳定性，平台将于 2026-12-26 02:00–04:00 (GMT+8) 进行例行维护。维护期间 SaaS 后台为只读状态，已完成订单不受影响，设备离线交易将在服务恢复后自动补传。如有疑问请联系平台运营。",
    initialStatus: "NEW",
  },
  {
    id: "NT-20261224-012", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261224-0086", category: "业务级告警", level: "L2",
    title: "料仓库存低于安全阈值", summary: "中央广场咖啡机 CM-2001 拿铁料仓剩余 8%，已触发低库存告警。",
    createdAt: "2026-12-24T08:20:00+08:00", timeLabel: "08:20",
    deepLink: "/alerts/AL-20261224-0086",
    dedupKey: "ABC Operator|CM-2001|A-LOWSTOCK|ep-20261224-01",
    source: "告警中心", machine: "CM-2001", site: "Central Plaza",
    alertTime: "2026-12-24 08:18", initialStatus: "UNREAD",
  },
  {
    id: "NT-20261224-011", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261224-0084", category: "系统级告警", level: "L3",
    title: "支付通道响应延迟", summary: "曼谷机场 T1-A01 VM-1001 支付回调平均耗时上升至 2.8s。",
    createdAt: "2026-12-24T07:55:00+08:00", timeLabel: "07:55",
    deepLink: "/alerts/AL-20261224-0084",
    source: "告警中心", machine: "VM-1001", site: "Bangkok T1",
    alertTime: "2026-12-24 07:52", initialStatus: "READ",
  },
  {
    id: "NT-20261223-010", tenantId: "PLATFORM", sourceType: "SYSTEM_MESSAGE",
    sourceId: "SM-20261223-001", category: "产品更新", level: "L2",
    title: "新版本功能更新公告", summary: "补货流程支持按货道快捷录入，报表新增点位原料销量统计。",
    createdAt: "2026-12-23T16:20:00+08:00", timeLabel: "昨天 16:20",
    deepLink: "/system-messages/SM-20261223-001",
    source: "系统消息", messageType: "产品更新", audience: "全平台租户",
    publisher: "Platform Admin", publishedAt: "2026-12-23 16:00",
    body: "本次更新包含三项内容：1) APP 补货流程新增按货道快捷录入与层级导航；2) 报表与分析新增「点位原料销量统计」；3) 设备详情页远程操作拆分为独立页面。更新已全量发布，无需额外配置。",
    initialStatus: "READ",
  },
  {
    id: "NT-20261223-009", tenantId: "ABC Operator", sourceType: "WORK_ORDER",
    sourceId: "WO-20261223-004", category: "工单通知", level: "L1",
    title: "工单处理超时提醒", summary: "机场 3 号柜 VM-1004 补货异常工单已超过约定处理时长。",
    createdAt: "2026-12-23T14:05:00+08:00", timeLabel: "昨天 14:05",
    deepLink: "/work-orders/WO-20261223-004",
    source: "工单中心", workOrder: "WO-20261223-004", initialStatus: "UNREAD",
  },
  {
    id: "NT-20261223-008", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261223-0081", category: "业务级告警", level: "L3",
    title: "商品临期预警", summary: "地铁站售卖机 VM-3001 第 3 层有 6 件商品将在 48 小时内临期。",
    createdAt: "2026-12-23T11:30:00+08:00", timeLabel: "昨天 11:30",
    deepLink: "/alerts/AL-20261223-0081",
    source: "告警中心", machine: "VM-3001", site: "Metro Station",
    alertTime: "2026-12-23 11:26", initialStatus: "READ",
  },
  {
    id: "NT-20261223-007", tenantId: "ABC Operator", sourceType: "WORK_ORDER",
    sourceId: "WO-20261223-002", category: "工单通知", level: "L3",
    title: "工单已由你处理完成", summary: "Central Plaza 设备清洁巡检工单已完成归档。",
    createdAt: "2026-12-23T09:12:00+08:00", timeLabel: "昨天 09:12",
    deepLink: "/work-orders/WO-20261223-002",
    source: "工单中心", workOrder: "WO-20261223-002", initialStatus: "READ",
  },
  {
    id: "NT-20261222-006", tenantId: "PLATFORM", sourceType: "SYSTEM_MESSAGE",
    sourceId: "SM-20261222-001", category: "运营通知", level: "L3",
    title: "12 月运营数据填报说明", summary: "请各租户于 12/28 前完成月度运营数据确认。",
    createdAt: "2026-12-22T15:40:00+08:00", timeLabel: "12/22 15:40",
    deepLink: "/system-messages/SM-20261222-001",
    source: "系统消息", messageType: "运营通知", audience: "指定租户",
    publisher: "Platform Admin", publishedAt: "2026-12-22 15:30",
    body: "12 月运营数据填报窗口已开放。请在 12/28 18:00 前于「报表与分析」中确认点位与商品维度数据，逾期将按系统采集值自动归档。",
    initialStatus: "UNREAD",
  },
  {
    id: "NT-20261222-005", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261222-0077", category: "系统级告警", level: "L2",
    title: "柜门异常开启", summary: "VM-1004 在非交易时段检测到柜门开启，请核查现场。",
    createdAt: "2026-12-22T13:18:00+08:00", timeLabel: "12/22 13:18",
    deepLink: "/alerts/AL-20261222-0077",
    source: "告警中心", machine: "VM-1004", site: "Bangkok T1",
    alertTime: "2026-12-22 13:15", initialStatus: "READ",
  },
  {
    id: "NT-20261222-004", tenantId: "ABC Operator", sourceType: "WORK_ORDER",
    sourceId: "WO-20261222-001", category: "工单通知", level: "L2",
    title: "新工单已分配给你", summary: "CM-2001 咖啡机清洗功能异常，需现场确认水路。",
    createdAt: "2026-12-22T10:02:00+08:00", timeLabel: "12/22 10:02",
    deepLink: "/work-orders/WO-20261222-001",
    source: "工单中心", workOrder: "WO-20261222-001", initialStatus: "READ",
  },
  {
    id: "NT-20261221-003", tenantId: "PLATFORM", sourceType: "SYSTEM_MESSAGE",
    sourceId: "SM-20261221-001", category: "公告", level: "L3",
    title: "平台服务条款更新说明", summary: "服务条款第 4.2 节数据留存周期说明已更新。",
    createdAt: "2026-12-21T17:00:00+08:00", timeLabel: "12/21 17:00",
    deepLink: "/system-messages/SM-20261221-001",
    source: "系统消息", messageType: "公告", audience: "全平台租户",
    publisher: "Platform Admin", publishedAt: "2026-12-21 16:45",
    body: "平台服务条款第 4.2 节关于业务数据留存周期的表述已更新，留存策略本身不变。本次仅为说明性调整，无需重新签署。",
    initialStatus: "READ",
  },
  {
    id: "NT-20261221-002", tenantId: "ABC Operator", sourceType: "ALERT",
    sourceId: "AL-20261221-0070", category: "业务级告警", level: "L2",
    title: "支付方式失败率上升", summary: "近 1 小时扫码支付失败率达 6.4%，高于阈值 3%。",
    createdAt: "2026-12-21T11:24:00+08:00", timeLabel: "12/21 11:24",
    deepLink: "/alerts/AL-20261221-0070",
    source: "告警中心", machine: "VM-3001", site: "Metro Station",
    alertTime: "2026-12-21 11:20", initialStatus: "READ",
  },
  {
    id: "NT-20261220-001", tenantId: "ABC Operator", sourceType: "WORK_ORDER",
    sourceId: "WO-20261220-003", category: "工单通知", level: "L3",
    title: "例行巡检工单已创建", summary: "12 月第四周设备例行巡检工单已生成并待分配。",
    createdAt: "2026-12-20T09:00:00+08:00", timeLabel: "12/20 09:00",
    deepLink: "/work-orders/WO-20261220-003",
    source: "工单中心", workOrder: "WO-20261220-003", initialStatus: "READ",
  },
] satisfies NotificationRecord[]

/** NC-011：列表按 created_at 倒序 */
export const NOTIFICATIONS: NotificationRecord[] = [...RAW].sort(
  (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
)

/** 4.1.2 通知可见范围不得大于业务数据权限范围（原型简化：租户 + 平台级） */
export function visibleFor(user: DemoUser, record: NotificationRecord): boolean {
  return user.tenantId === "PLATFORM" || record.tenantId === user.tenantId || record.tenantId === "PLATFORM"
}

/** 8.2 用户通知记录集合：构建当前用户的收件箱 */
export function buildRecipientInbox(user: DemoUser): RecipientNotification[] {
  return NOTIFICATIONS.filter((n) => visibleFor(user, n)).map((n) => ({
    recipientNotificationId: `${user.id}:${n.id}`,
    notificationId: n.id,
    userId: user.id,
    tenantId: user.tenantId,
    readStatus: n.initialStatus,
    deliveredAt: n.initialStatus === "NEW" ? null : n.createdAt,
    readAt: n.initialStatus === "READ" ? n.createdAt : null,
  }))
}

const STORAGE_KEY = "nc:recipient:"

/** 阅读状态按 user_id 独立持久化，模拟三端共享的服务端状态（SY-001～SY-004） */
export function loadStatusMap(userId: string): Record<string, ReadStatus> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY + userId)
    return raw ? (JSON.parse(raw) as Record<string, ReadStatus>) : {}
  } catch {
    return {}
  }
}

export function saveStatusMap(userId: string, map: Record<string, ReadStatus>): void {
  try {
    localStorage.setItem(STORAGE_KEY + userId, JSON.stringify(map))
  } catch {
    /* 隐私模式 / file:// 下忽略持久化失败，页面内状态仍可用 */
  }
}

/* 9.5 发布成功后新增的通知主记录，与静态 mock 合并后进入 9.2 列表（发布闭环） */
const PUBLISHED_KEY = "nc:published-notifications"

export function loadPublishedNotifications(): NotificationRecord[] {
  try {
    const raw = localStorage.getItem(PUBLISHED_KEY)
    return raw ? (JSON.parse(raw) as NotificationRecord[]) : []
  } catch {
    return []
  }
}

export function savePublishedNotifications(list: NotificationRecord[]): void {
  try {
    localStorage.setItem(PUBLISHED_KEY, JSON.stringify(list))
  } catch {
    /* 忽略持久化失败 */
  }
}

/** 通知主记录全集：动态发布记录 + 静态 mock，统一按创建时间倒序（NC-011） */
export function allNotifications(): NotificationRecord[] {
  return [...loadPublishedNotifications(), ...NOTIFICATIONS].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
}
