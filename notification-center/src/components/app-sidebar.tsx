/**
 * 方案 A · 独立二级侧栏（shadcn/ui 官方 Sidebar 组件族）
 * 一级：固定展开 196px Sidebar；二级：208px 可折叠为 52px 图标条。
 * 分组名「运营」「NEW」保持不变，嵌入态 ?embed=1 时不渲染本组件。
 */
import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import {
  Bell, Boxes, Building2, ChartColumn, CreditCard, Inbox,
  Layers3, LayoutDashboard, Megaphone, Package, ReceiptText, Settings,
  ClipboardList, ChevronRight,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

type NavItem = { mod: string; label: string; icon: LucideIcon; caret?: boolean }

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "运营",
    items: [
      { mod: "dashboard", label: "数据看板", icon: LayoutDashboard },
      { mod: "tenant", label: "租户管理", icon: Building2 },
      { mod: "catalog", label: "商品", icon: Package, caret: true },
      { mod: "brandcomp", label: "品牌组件", icon: Layers3, caret: true },
      { mod: "machine", label: "机器", icon: Boxes },
      { mod: "orders", label: "订单", icon: ReceiptText },
      { mod: "payment", label: "支付管理", icon: CreditCard },
      { mod: "analytics", label: "报表与分析", icon: ChartColumn },
    ],
  },
  {
    title: "NEW",
    items: [
      { mod: "notification", label: "通知中心", icon: Inbox },
      { mod: "alert", label: "告警", icon: Bell },
      { mod: "billing", label: "订阅与计费", icon: ClipboardList },
      { mod: "settings", label: "系统设置", icon: Settings },
    ],
  },
]

type Props = {
  unread: number
  activeMod: string
  subView: "inbox" | "settings" | "messages"
  onNavigate: (mod: string) => void
  onSubNavigate: (view: "inbox" | "settings" | "messages") => void
}

const SUB_ITEMS = [
  { view: "inbox" as const, label: "通知列表", icon: Inbox },
  { view: "settings" as const, label: "通知设置", icon: Settings },
  { view: "messages" as const, label: "系统消息管理", icon: Megaphone },
]

export function AppSidebar({ unread, activeMod, subView, onNavigate, onSubNavigate }: Props) {
  return (
    <>
      {/* 一级侧栏：固定展开，官方 Sidebar 组件族 */}
      <aside className="vs-rail" aria-label="一级菜单">
        <SidebarHeader className="vs-brand">
          <span className="vs-logo">V</span>
          <span className="vs-brand-name">VendSolution</span>
        </SidebarHeader>
        <SidebarContent>
          {GROUPS.map((group) => (
            <SidebarGroup key={group.title}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = item.mod === activeMod
                  return (
                    <SidebarMenuItem key={item.mod}>
                      <SidebarMenuButton
                        isActive={active}
                        onClick={() => onNavigate(item.mod)}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon className="size-4" strokeWidth={1.8} />
                        <span>{item.label}</span>
                        {item.caret && <ChevronRight className="ml-auto size-3.5 opacity-60" />}
                      </SidebarMenuButton>
                      {item.mod === "notification" && unread > 0 && (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground">
                          {unread > 99 ? "99+" : unread}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </aside>

      {/* 二级侧栏：官方 Sidebar collapsible="icon"，208px ↔ 52px */}
      <Sidebar collapsible="icon" className="vs-sub" aria-label="二级菜单">
        <SidebarHeader className="vs-sub-header">
          <span className="vs-sub-title">通知中心</span>
          <SidebarTrigger className="ml-auto group-data-[state=collapsed]/sidebar-wrapper:hidden" aria-label="收起二级菜单" />
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {SUB_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.view}>
                    <SidebarMenuButton
                      isActive={subView === item.view}
                      tooltip={item.label}
                      onClick={() => onSubNavigate(item.view)}
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.view === "inbox" && unread > 0 && (
                      <SidebarMenuBadge className="bg-primary text-primary-foreground">
                        {unread > 99 ? "99+" : unread}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </>
  )
}

/** 顶栏：官方 Breadcrumb + 折叠态展开入口 */
export function AppTopbar({
  unread,
  subView,
  onBell,
  children,
}: {
  unread: number
  subView: "inbox" | "settings" | "messages"
  onBell: () => void
  children: ReactNode
}) {
  const crumbRoot = "通知中心"
  const crumbLeaf = subView === "settings" ? "通知设置" : subView === "messages" ? "系统消息管理" : "通知列表"
  return (
    <header className="vs-topbar">
      <div className="vs-crumbs-wrap">
        <SidebarTrigger className="mr-1 hidden group-data-[state=collapsed]/sidebar-wrapper:flex" aria-label="展开二级菜单" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="text-muted-foreground">{crumbRoot}</BreadcrumbItem>
            <BreadcrumbSeparator><ChevronRight className="size-3.5" /></BreadcrumbSeparator>
            <BreadcrumbItem><BreadcrumbPage>{crumbLeaf}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="vs-top-right">
        <button className="vs-bell" onClick={onBell} aria-label={`通知中心，${unread} 条未读`} title="通知中心">
          <Bell className="size-4" strokeWidth={1.8} />
          {unread > 0 && <span className="vs-bell-badge">{unread > 99 ? "99+" : unread}</span>}
        </button>
        {children}
      </div>
    </header>
  )
}
