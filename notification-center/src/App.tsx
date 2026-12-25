/**
 * Notification Center · 独立预览壳
 * 复刻现有 Web 后台左侧菜单，「通知中心」下含通知列表、通知设置、系统消息管理。
 * 页面：9.2 通知列表 + 9.3 详情抽屉 / 9.4 系统消息管理 / 9.5 新建发布。
 * ?embed=1 时隐藏自带 shell，由主入口 iframe 承载；view 指定初始页面。
 */
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react"
import { Moon, Sun } from "lucide-react"
import { toast } from "sonner"

import { AppSidebar, AppTopbar } from "@/components/app-sidebar"
import { NotificationCenter } from "@/components/notification-center"
import { NotificationSettings } from "@/components/notification-settings"
import { SystemMessages } from "@/components/system-messages"
import { SystemMessageEditor } from "@/components/system-message-editor"
import { Toaster } from "@/components/ui/sonner"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useTheme } from "@/components/theme-provider"
import {
  TYPE_LABELS, USERS, allNotifications, loadStatusMap, saveStatusMap, visibleFor,
  type NotificationRecord, type ReadStatus,
} from "@/data/notifications"
import { loadMessages, publishMessage, type MessageDraft } from "@/data/system-messages"

const DEFAULT_USER = USERS[0]
type View = "inbox" | "settings" | "messages" | "editor"

const params = new URLSearchParams(window.location.search)
const EMBED = params.get("embed") === "1"
const initialView: View = (["inbox", "settings", "messages", "editor"] as const).includes(params.get("view") as View)
  ? (params.get("view") as View)
  : "inbox"

function initialStatus(rec: NotificationRecord): ReadStatus { return rec.initialStatus }

export function App() {
  const [view, setView] = useState<View>(initialView)
  const [userId, setUserId] = useState(DEFAULT_USER.id)
  const [statusMap, setStatusMap] = useState<Record<string, ReadStatus>>(() => loadStatusMap(DEFAULT_USER.id))
  const [records, setRecords] = useState<NotificationRecord[]>(() => allNotifications())
  const [messages, setMessages] = useState(() => loadMessages())
  const [subCollapsed, setSubCollapsed] = useState(false)
  const [pendingDetailId, setPendingDetailId] = useState<string | null>(null)
  const { theme, setTheme } = useTheme()
  const user = USERS.find((u) => u.id === userId) ?? DEFAULT_USER
  const activeMod = "notification"
  const subView: "inbox" | "settings" | "messages" =
    view === "settings" ? "settings" : view === "inbox" ? "inbox" : "messages"

  // 4.1.3 阅读状态按接收人独立保存：切换用户即切换对应用户通知记录
  useEffect(() => { setStatusMap(loadStatusMap(userId)) }, [userId])

  // 5.3 NEW 是分发中的短暂状态：8 秒后解析完成自动转 UNREAD
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStatusMap((prev) => {
        const next = { ...prev }
        let changed = false
        records.filter((n) => visibleFor(user, n)).forEach((rec) => {
          if ((next[rec.id] ?? initialStatus(rec)) === "NEW") { next[rec.id] = "UNREAD"; changed = true }
        })
        if (!changed) return prev
        saveStatusMap(userId, next)
        return next
      })
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [userId, user, records])

  const statusOf = useCallback((rec: NotificationRecord) =>
    statusMap[rec.id] ?? initialStatus(rec), [statusMap])

  const unread = useMemo(() =>
    records.filter((rec) => visibleFor(user, rec) && statusOf(rec) !== "READ").length,
  [user, records, statusOf])

  // NC-010 / SY-004：嵌入主入口时向宿主上报当前用户未读数，供顶栏铃铛徽标使用
  useEffect(() => {
    if (EMBED) window.parent.postMessage({ type: "vendsolution:notification-unread", unread }, "*")
  }, [unread])

  const onRead = useCallback((id: string) => {
    setStatusMap((prev) => {
      const next = { ...prev, [id]: "READ" as ReadStatus }
      saveStatusMap(userId, next)
      return next
    })
  }, [userId])

  const onReadAll = useCallback(() => {
    setStatusMap((prev) => {
      const next = { ...prev }
      records.filter((n) => visibleFor(user, n)).forEach((rec) => { next[rec.id] = "READ" })
      saveStatusMap(userId, next)
      return next
    })
  }, [userId, user, records])

  // 顶栏铃铛 Popover 数据：与通知列表同源、同一阅读状态口径，默认取最近 5 条
  const popoverItems = useMemo(() =>
    records.filter((rec) => visibleFor(user, rec)).slice(0, 5).map((rec) => ({
      id: rec.id,
      source: rec.source,
      timeLabel: rec.timeLabel,
      title: rec.title,
      summary: rec.summary,
      type: TYPE_LABELS[rec.sourceType as keyof typeof TYPE_LABELS] ?? rec.category,
      read: statusOf(rec) === "READ",
    })),
  [user, records, statusOf])

  useEffect(() => {
    if (EMBED) window.parent.postMessage({ type: "vendsolution:nc-popover-data", items: popoverItems, unread }, "*")
  }, [popoverItems, unread])

  // 嵌入主入口时接收宿主指令：二级菜单切换、Popover 刷新/已读/打开详情
  useEffect(() => {
    if (!EMBED) return
    const onMessage = (e: MessageEvent) => {
      const data = e.data
      if (!data || typeof data.type !== "string") return
      if (data.type === "vendsolution:nc-view") {
        const next = data.view as View
        if (["inbox", "settings", "messages"].includes(next)) setView(next)
      } else if (data.type === "vendsolution:nc-popover-request") {
        window.parent.postMessage({ type: "vendsolution:nc-popover-data", items: popoverItems, unread }, "*")
      } else if (data.type === "vendsolution:nc-popover-read") {
        if (data.id) onRead(String(data.id))
      } else if (data.type === "vendsolution:nc-popover-read-all") {
        onReadAll()
      } else if (data.type === "vendsolution:nc-open") {
        const id = String(data.id || "")
        setView("inbox")
        setPendingDetailId(id)
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [popoverItems, unread, onRead, onReadAll])

  // SM-006 / SM-007：发布 → 解析接收人 → 独立 UNREAD 记录 → 通知列表可见
  const onPublish = (draft: MessageDraft) => {
    try {
      const result = publishMessage(draft)
      setMessages(loadMessages())
      setRecords(allNotifications())
      setStatusMap(loadStatusMap(userId))
      setView("messages")
      toast.success(`已发布「${result.message.title}」，为 ${result.recipients} 位接收人创建未读通知`)
    } catch (e) {
      // PRD 10：接收范围内无有效用户时阻止发布，不生成部分可见的已发布状态
      toast.error(e instanceof Error ? e.message : "发布失败，请重试")
    }
  }

  const handleNavigate = (mod: string) => {
    if (mod === "notification") setView("inbox")
    else toast.info("本次预览仅开放「通知中心」，其余模块沿用现有后台")
  }

  const changeView = (next: View) => {
    setView(next)
    const url = new URL(window.location.href)
    url.searchParams.set("view", next)
    window.history.replaceState(null, "", url)
  }

  const page = view === "inbox" ? (
    <NotificationCenter
      user={user}
      records={records}
      statusMap={statusMap}
      onRead={onRead}
      onReadAll={onReadAll}
      openId={pendingDetailId}
      onOpenHandled={() => setPendingDetailId(null)}
    />
  ) : view === "settings" ? (
    <NotificationSettings />
  ) : view === "messages" ? (
    <SystemMessages messages={messages} onNew={() => changeView("editor")} />
  ) : (
    <SystemMessageEditor onBack={() => changeView("messages")} onPublish={onPublish} />
  )

  // 嵌入主入口时由宿主菜单接管导航，仅渲染内容区，避免出现双层侧栏
  if (EMBED) {
    return (
      <div className="nc-embed">
        {page}
        <Toaster position="top-center" />
      </div>
    )
  }

  return (
    <SidebarProvider
      open={!subCollapsed}
      onOpenChange={(open) => setSubCollapsed(!open)}
      data-state={subCollapsed ? "collapsed" : "expanded"}
      style={{ "--sidebar-width": "13rem", "--sidebar-width-icon": "3.25rem" } as CSSProperties}
    >
      <div className="vs-app">
        <AppSidebar
          unread={unread}
          activeMod={activeMod}
          subView={subView}
          onNavigate={handleNavigate}
          onSubNavigate={changeView}
        />
        <SidebarInset className="vs-main">
          <AppTopbar
            unread={unread}
            subView={subView}
            onBell={() => changeView("inbox")}
          >
            <select className="vs-role" value={userId} onChange={(e) => setUserId(e.target.value)} aria-label="切换演示用户">
              {USERS.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
            <button
              className="vs-icon-btn"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="切换亮暗主题"
              aria-label="切换亮暗主题"
            >
              {theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </button>
            <span className="vs-avatar">祥</span>
          </AppTopbar>
          <div className="vs-content">{page}</div>
        </SidebarInset>
      </div>
      <Toaster position="top-center" />
    </SidebarProvider>
  )
}

export default App
