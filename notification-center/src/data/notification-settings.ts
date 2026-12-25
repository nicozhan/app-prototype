/**
 * 通知设置（PRD V1.2 第 14 章 + 二级子项目配置）
 * 租户级接收人与分类规则；邮箱来自账号资料，P0 不用于邮件发送。
 * 配置仅作用于保存之后产生的新通知。
 */
export type AccountStatus = "Active" | "Inactive"
export type CategoryKey = "machine" | "operations" | "order" | "workorder" | "platform"
export type DetailCategoryKey = Exclude<CategoryKey, "platform">
export type Frequency = "realtime" | "hourly" | "daily" | "weekly"
export type TimeWindow = "all" | "work" | "quiet" | "custom"
export type ChannelKey = "inSite" | "app" | "mini"
export type Channels = Record<ChannelKey, boolean>

export interface AdminAccount {
  id: string
  name: string
  role: string
  email: string
  phone: string
  tenant: "current" | "other"
  status: AccountStatus
  isDefault?: boolean
}

export interface ItemRule {
  on: boolean
}

export interface CategoryRule {
  on: boolean
  ids: string[]
  channels: Channels
  window: TimeWindow
  from: string
  to: string
  frequency: Frequency
  items: Record<string, ItemRule>
}

export const CHANNEL_LABELS: Record<ChannelKey, string> = {
  inSite: "站内信",
  app: "APP",
  mini: "小程序",
}

export const CHANNEL_KEYS: ChannelKey[] = ["inSite", "app", "mini"]

export const defaultChannels = (): Channels => ({ inSite: true, app: true, mini: false })

/* 兼容旧版渠道键（inApp / push / email → 站内信 / APP / 小程序） */
export function normalizeChannels(raw?: Record<string, unknown> | null): Channels {
  const get = (key: string, legacy: string, fallback: boolean): boolean => {
    const v = raw?.[key] ?? raw?.[legacy]
    return typeof v === "boolean" ? v : fallback
  }
  return {
    inSite: get("inSite", "inApp", true),
    app: get("app", "push", true),
    mini: get("mini", "email", false),
  }
}

export interface NotificationSettingsState {
  recipients: string[]
  memberChannels: Record<string, Channels>
  rules: Record<CategoryKey, CategoryRule>
}

export interface NotifyItem {
  id: string
  name: string
}

export interface CategoryDef {
  key: CategoryKey
  title: string
  detail?: boolean
  locked?: boolean
  defaultOnIds?: string[]
  items?: NotifyItem[]
}

export const ACCOUNTS: AdminAccount[] = [
  { id: "a1", name: "陈祥", role: "超级管理员", email: "chen.xiang@vendsolution.com", phone: "+852 9123 4567", tenant: "current", status: "Active", isDefault: true },
  { id: "a2", name: "林嘉怡", role: "运营管理员", email: "lin.jiayi@vendsolution.com", phone: "+852 9234 5678", tenant: "current", status: "Active" },
  { id: "a3", name: "张伟明", role: "区域管理员", email: "zhang.weiming@vendsolution.com", phone: "+86 138 0013 8000", tenant: "current", status: "Active" },
  { id: "a4", name: "黄思琪", role: "财务管理员", email: "huang.siqi@vendsolution.com", phone: "+852 9456 7890", tenant: "current", status: "Active" },
  { id: "a5", name: "吴俊杰", role: "客服管理员", email: "wu.junjie@vendsolution.com", phone: "+86 139 0013 9000", tenant: "current", status: "Active" },
  { id: "a6", name: "周雅婷", role: "门店经理", email: "zhou.yating@vendsolution.com", phone: "+852 9567 8901", tenant: "current", status: "Active" },
  { id: "a7", name: "其他租户", role: "管理员", email: "admin@other.com", phone: "+86 137 0000 0000", tenant: "other", status: "Active" },
]

export const CATEGORIES: CategoryDef[] = [
  {
    key: "machine", title: "机器通知", detail: true, defaultOnIds: ["a1", "a2"],
    items: [
      { id: "machine_alert", name: "机器告警" },
      { id: "device_status", name: "设备状态变化" },
      { id: "device_offline", name: "设备离线 / 上线" },
      { id: "stock_low", name: "库存不足" },
    ],
  },
  {
    key: "operations", title: "运营通知", detail: true, defaultOnIds: ["a1"],
    items: [
      { id: "restock_task", name: "补货任务" },
      { id: "restock_done", name: "补货完成" },
      { id: "maintenance", name: "维护提醒" },
      { id: "operation_exception", name: "运营异常" },
    ],
  },
  {
    key: "order", title: "订单通知", detail: true, defaultOnIds: ["a1"],
    items: [
      { id: "order_created", name: "订单创建" },
      { id: "order_status", name: "订单状态变化" },
      { id: "payment_failed", name: "支付失败" },
      { id: "refund", name: "退款通知" },
    ],
  },
  {
    key: "workorder", title: "工单通知", detail: true, defaultOnIds: ["a1"],
    items: [
      { id: "wo_created", name: "工单创建" },
      { id: "wo_assigned", name: "工单指派" },
      { id: "wo_progress", name: "工单进度更新" },
      { id: "wo_closed", name: "工单关闭" },
    ],
  },
  {
    key: "platform", title: "平台通知", locked: true, defaultOnIds: ["a1"],
  },
]

export const WINDOW_LABELS: Record<TimeWindow, string> = {
  all: "全天",
  work: "工作时间",
  quiet: "夜间免打扰",
  custom: "自定义",
}

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  realtime: "实时",
  hourly: "每小时汇总",
  daily: "每日汇总",
  weekly: "每周汇总",
}

const STORAGE_KEY = "nc:notification-settings"
const defaultItem = (on: boolean): ItemRule => ({ on })
const VALID_WINDOWS: TimeWindow[] = ["all", "work", "quiet", "custom"]
const VALID_FREQUENCIES: Frequency[] = ["realtime", "hourly", "daily", "weekly"]

export function defaultSettings(): NotificationSettingsState {
  const rules = {} as Record<CategoryKey, CategoryRule>
  CATEGORIES.forEach((cat) => {
    const items: Record<string, ItemRule> = {}
    cat.items?.forEach((it, idx) => { items[it.id] = defaultItem(idx < 2) })
    rules[cat.key] = {
      on: true,
      ids: cat.defaultOnIds ? [...cat.defaultOnIds] : ["a1"],
      channels: defaultChannels(),
      window: "all",
      from: "09:00",
      to: "18:00",
      frequency: "realtime",
      items,
    }
  })
  const memberChannels: Record<string, Channels> = {}
  ACCOUNTS.forEach((a) => {
    memberChannels[a.id] = a.isDefault
      ? { inSite: true, app: true, mini: true }
      : defaultChannels()
  })
  return { recipients: ["a1", "a2", "a3"], memberChannels, rules }
}

export function accountById(id: string): AdminAccount | undefined {
  return ACCOUNTS.find((a) => a.id === id)
}

export function loadSettings(): NotificationSettingsState {
  const fallback = defaultSettings()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<NotificationSettingsState>
    if (!Array.isArray(parsed.recipients) || !parsed.recipients.includes("a1")) return fallback
    fallback.recipients = parsed.recipients.filter((id) => !!accountById(id))
    const savedMemberChannels = parsed.memberChannels as Record<string, Record<string, unknown>> | undefined
    ACCOUNTS.forEach((a) => {
      if (savedMemberChannels?.[a.id]) fallback.memberChannels[a.id] = normalizeChannels(savedMemberChannels[a.id])
    })
    CATEGORIES.forEach((cat) => {
      const saved = parsed.rules?.[cat.key]
      const target = fallback.rules[cat.key]
      if (saved) {
        target.on = cat.locked ? true : !!saved.on
        target.ids = (Array.isArray(saved.ids) ? saved.ids : []).filter(
          (id) => fallback.recipients.includes(id) && !!accountById(id),
        )
        if (saved.channels) target.channels = normalizeChannels(saved.channels as Record<string, unknown>)
        const legacy = Object.values(saved.items ?? {})[0] as
          | (ItemRule & { window?: TimeWindow; from?: string; to?: string; frequency?: Frequency })
          | undefined
        const win = saved.window ?? legacy?.window
        const freq = saved.frequency ?? legacy?.frequency
        target.window = VALID_WINDOWS.includes(win as TimeWindow) ? (win as TimeWindow) : "all"
        target.from = saved.from ?? legacy?.from ?? "09:00"
        target.to = saved.to ?? legacy?.to ?? "18:00"
        target.frequency = VALID_FREQUENCIES.includes(freq as Frequency) ? (freq as Frequency) : "realtime"
        cat.items?.forEach((it) => {
          target.items[it.id] = { on: !!saved.items?.[it.id]?.on }
        })
      }
    })
    return fallback
  } catch {
    return fallback
  }
}

export function saveSettings(state: NotificationSettingsState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 隐私模式或存储受限时忽略，保留内存态
  }
}
