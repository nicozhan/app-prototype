/**
 * 通知中心列表页（PRD 9.2）+ 详情抽屉（PRD 9.3）
 * 完全使用 preset b1ZzrZbu5 生成的 shadcn 组件与语义 token，
 * 无自定义 .nc-* 样式覆盖；阅读状态按 user_id 独立保存。
 */
import { useEffect, useMemo, useState, type MouseEvent } from "react"
import { ArrowRight, CheckCheck, Inbox } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  STATUS_LABELS, TYPE_LABELS, visibleFor,
  type DemoUser, type Level, type NotificationRecord, type ReadStatus, type SourceType,
} from "@/data/notifications"

const PAGE_SIZE = 5
const LEVEL_LABELS: Record<Level, string> = { L1: "一级", L2: "二级", L3: "三级" }
const TYPE_TABS = [
  { value: "ALL", label: "全部" },
  { value: "ALERT", label: "告警" },
  { value: "WORK_ORDER", label: "工单" },
  { value: "SYSTEM_MESSAGE", label: "系统消息" },
] as const
const STATUS_TABS = [
  { value: "ALL", label: "全部" },
  { value: "NEW", label: "新建" },
  { value: "UNREAD", label: "未读" },
  { value: "READ", label: "已读" },
] as const

type TypeFilter = (typeof TYPE_TABS)[number]["value"]
type StatusFilter = (typeof STATUS_TABS)[number]["value"]

type Props = {
  user: DemoUser
  records: NotificationRecord[]
  statusMap: Record<string, ReadStatus>
  onRead: (id: string) => void
  onReadAll: () => void
  openId?: string | null
  onOpenHandled?: () => void
}

function LevelBadge({ level }: { level: Level }) {
  const variant = level === "L1" ? "destructive" : level === "L2" ? "default" : "secondary"
  return <Badge variant={variant}>{LEVEL_LABELS[level]}</Badge>
}

function sourceLine(rec: NotificationRecord): string {
  if (rec.sourceType === "ALERT") return `设备 ${rec.machine ?? "-"} · ${rec.site ?? "-"}`
  if (rec.sourceType === "WORK_ORDER") return `工单 ${rec.workOrder ?? "-"}`
  return rec.audience ?? "-"
}

function detailCta(rec: NotificationRecord): string {
  if (rec.sourceType === "ALERT") return "查看原始告警详情"
  if (rec.sourceType === "WORK_ORDER") return "查看原始工单详情"
  return "查看消息详情"
}

export function NotificationCenter({ user, records, statusMap, onRead, onReadAll, openId, onOpenHandled }: Props) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL")
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)

  const statusOf = (rec: NotificationRecord): ReadStatus => statusMap[rec.id] ?? rec.initialStatus

  /** 权限范围过滤 + 两级组合筛选 + 创建时间倒序（NC-004 / NC-005 / NC-011） */
  const filtered = useMemo(() => records.filter((rec) => {
    if (!visibleFor(user, rec)) return false
    if (typeFilter !== "ALL" && rec.sourceType !== typeFilter) return false
    if (statusFilter !== "ALL" && statusOf(rec) !== statusFilter) return false
    return true
  }), [user, records, typeFilter, statusFilter, statusMap])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const unreadCount = records.filter((rec) => visibleFor(user, rec) && statusOf(rec) !== "READ").length
  const detail = records.find((rec) => rec.id === detailId) ?? null

  useEffect(() => { setPage(1) }, [typeFilter, statusFilter, user.id])

  // 顶栏铃铛 Popover 点击条目后，由宿主指令打开对应详情抽屉
  useEffect(() => {
    if (!openId) return
    const rec = records.find((r) => r.id === openId)
    if (rec) { setDetailId(rec.id); onRead(rec.id) }
    onOpenHandled?.()
  }, [openId, records, onRead, onOpenHandled])

  const openDetail = (rec: NotificationRecord) => {
    setDetailId(rec.id)
    onRead(rec.id) // NC-008：打开详情即标记当前用户已读
  }

  const handleReadAll = () => {
    if (unreadCount === 0) { toast.info("当前没有未读通知"); return } // NC-009 幂等
    onReadAll()
    toast.success(`已将 ${unreadCount} 条通知标记为已读`)
  }

  const goPage = (n: number) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    setPage(Math.max(1, Math.min(pageCount, n)))
  }

  return (
    <div className="mx-auto max-w-[1040px]">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">通知中心</h1>
        <Button variant="outline" size="sm" onClick={handleReadAll}>
          <CheckCheck className="size-3.5" /> 全部标记为已读
        </Button>
      </div>

      <Card className="overflow-hidden gap-0">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
            <TabsList>
              {TYPE_TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
          <Separator orientation="vertical" className="h-5" />
          <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <TabsList>
              {STATUS_TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
            共 {filtered.length} 条 · {unreadCount} 条未读
          </span>
        </div>
        <Separator />

        {paged.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground">
            <Inbox className="size-7" strokeWidth={1.5} />
            <span className="text-sm font-medium text-foreground">没有符合条件的通知</span>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[9%] pl-4 text-muted-foreground">等级</TableHead>
                <TableHead className="w-[12%] text-muted-foreground">类型</TableHead>
                <TableHead className="text-muted-foreground">标题</TableHead>
                <TableHead className="w-[13%] text-muted-foreground">状态</TableHead>
                <TableHead className="w-[11%] text-muted-foreground">时间</TableHead>
                <TableHead className="w-[8%] pr-4 text-right text-muted-foreground">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((rec) => {
                const st = statusOf(rec)
                const unread = st !== "READ"
                return (
                  <TableRow key={rec.id} className="cursor-pointer" onClick={() => openDetail(rec)}>
                    <TableCell className="pl-4"><LevelBadge level={rec.level} /></TableCell>
                    <TableCell><Badge variant="outline">{TYPE_LABELS[rec.sourceType as SourceType]}</Badge></TableCell>
                    <TableCell className="whitespace-normal">
                      <div className={unread ? "font-semibold text-foreground" : "text-foreground"}>{rec.title}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">{sourceLine(rec)}</div>
                    </TableCell>
                    <TableCell>
                      {unread ? <Badge>{STATUS_LABELS[st]}</Badge> : <span className="text-muted-foreground">已读</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{rec.timeLabel}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); openDetail(rec) }}
                      >
                        详情
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}

        <Separator />
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs text-muted-foreground tabular-nums">第 {currentPage} / {pageCount} 页</span>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious href={`#page-${currentPage - 1}`} text="上一页" onClick={goPage(currentPage - 1)} aria-disabled={currentPage === 1} />
              </PaginationItem>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <PaginationItem key={n}>
                  <PaginationLink href={`#page-${n}`} isActive={n === currentPage} onClick={goPage(n)}>{n}</PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext href={`#page-${currentPage + 1}`} text="下一页" onClick={goPage(currentPage + 1)} aria-disabled={currentPage === pageCount} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      {/* PRD 9.3 通知详情抽屉 */}
      <Sheet open={detail !== null} onOpenChange={(open) => { if (!open) setDetailId(null) }}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>通知详情</SheetTitle>
          </SheetHeader>
          <Separator />
          {detail && (
            <>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex flex-wrap items-center gap-1.5">
                  <LevelBadge level={detail.level} />
                  <Badge variant="outline">{TYPE_LABELS[detail.sourceType as SourceType]}</Badge>
                  <Badge variant="outline">{detail.category}</Badge>
                  <span className="ml-auto text-xs text-muted-foreground tabular-nums">{detail.timeLabel}</span>
                </div>
                <h2 className="mt-4 text-sm font-semibold">{detail.title}</h2>
                <dl className="my-5 grid grid-cols-[84px_1fr] gap-y-2 text-xs">
                  {detail.sourceType === "ALERT" && (
                    <>
                      <dt className="text-muted-foreground">设备</dt><dd>{detail.machine}</dd>
                      <dt className="text-muted-foreground">租户</dt><dd>{detail.tenantId}</dd>
                      <dt className="text-muted-foreground">位置</dt><dd>{detail.site}</dd>
                      <dt className="text-muted-foreground">告警时间</dt><dd>{detail.alertTime}</dd>
                      <dt className="text-muted-foreground">告警 ID</dt><dd>{detail.sourceId}</dd>
                    </>
                  )}
                  {detail.sourceType === "WORK_ORDER" && (
                    <>
                      <dt className="text-muted-foreground">工单编号</dt><dd>{detail.workOrder}</dd>
                      <dt className="text-muted-foreground">租户</dt><dd>{detail.tenantId}</dd>
                      <dt className="text-muted-foreground">创建时间</dt><dd>{detail.createdAt.slice(0, 16).replace("T", " ")}</dd>
                      <dt className="text-muted-foreground">工单 ID</dt><dd>{detail.sourceId}</dd>
                    </>
                  )}
                  {detail.sourceType === "SYSTEM_MESSAGE" && (
                    <>
                      <dt className="text-muted-foreground">消息类型</dt><dd>{detail.messageType}</dd>
                      <dt className="text-muted-foreground">接收范围</dt><dd>{detail.audience}</dd>
                      <dt className="text-muted-foreground">发布人</dt><dd>{detail.publisher}</dd>
                      <dt className="text-muted-foreground">发布时间</dt><dd>{detail.publishedAt}</dd>
                    </>
                  )}
                </dl>
                <Separator />
                <p className="mt-4 text-xs leading-relaxed">{detail.body ?? detail.summary}</p>
                {detail.sourceType === "SYSTEM_MESSAGE" && (
                  <p className="mt-2 text-xs text-muted-foreground">{detail.summary}</p>
                )}
              </div>
              <SheetFooter>
                <Button className="w-full" size="lg" onClick={() => toast.info("原型演示：跳转原始详情")}>
                  {detailCta(detail)} <ArrowRight className="size-3.5" />
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
