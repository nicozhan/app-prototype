/**
 * PRD 9.4「系统消息管理列表」+ SM-001
 * 表格列：标题 / 类型 / 等级 / 接收范围 / 发布人 / 时间 / 状态。
 * 点击行打开详情 Sheet 查看正文与发布信息（承接 9.3 系统消息详情）。
 */
import { useState } from "react"
import { ArrowRight, Megaphone, Plus } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { audienceLabel, type SystemMessage } from "@/data/system-messages"

type Props = {
  messages: SystemMessage[]
  onNew: () => void
}

function LevelBadge({ level }: { level: string }) {
  const tone = level === "L1"
    ? "border-destructive/20 bg-destructive/10 text-destructive"
    : level === "L2"
      ? "border-primary/20 bg-primary/10 text-primary"
      : "border-border bg-muted text-muted-foreground"
  return <span className={`nc-level ${tone}`}>{level}</span>
}

export function SystemMessages({ messages, onNew }: Props) {
  const [detailId, setDetailId] = useState<string | null>(null)
  const detail = messages.find((m) => m.id === detailId) ?? null

  return (
    <div className="nc-page">
      <div className="nc-head">
        <div>
          <div className="nc-eyebrow">SYSTEM MESSAGES</div>
          <h1 className="nc-h1">系统消息</h1>
          <div className="nc-sub">平台公告、维护通知、产品更新与运营通知的统一发布管理</div>
        </div>
        <Button className="nc-readall" onClick={onNew}>
          <Plus className="size-3.5" /> 新建系统消息
        </Button>
      </div>

      <Card className="nc-card sm-card">
        <div className="sm-card-hd">
          <span>已发布消息</span>
          <span className="sm-card-count">{messages.length} 条</span>
        </div>
        {messages.length === 0 ? (
          <div className="nc-empty">
            <Megaphone className="size-7" strokeWidth={1.5} />
            <div className="nc-empty-title">暂无系统消息</div>
            <div className="nc-empty-sub">点击「新建系统消息」创建第一条公告</div>
          </div>
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>标题</th><th>类型</th><th>等级</th><th>接收范围</th><th>发布人</th><th>发布时间</th><th>状态</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id} onClick={() => setDetailId(m.id)} tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter") setDetailId(m.id) }}>
                    <td className="sm-title-cell">{m.title}</td>
                    <td>{m.messageType}</td>
                    <td><LevelBadge level={m.level} /></td>
                    <td className="sm-audience">{audienceLabel(m)}</td>
                    <td>{m.publisher}</td>
                    <td className="sm-time">{m.publishedAt}</td>
                    <td><Badge variant="secondary" className="sm-status">已发布</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Sheet open={!!detail} onOpenChange={(open) => { if (!open) setDetailId(null) }}>
        <SheetContent side="right" className="nc-sheet">
          <SheetHeader className="nc-sheet-hd">
            <SheetTitle className="nc-sheet-title">系统消息详情</SheetTitle>
            <SheetDescription className="sr-only">系统消息正文与发布信息</SheetDescription>
          </SheetHeader>
          {detail && (
            <>
              <div className="nc-sheet-body">
                <div className="nc-sheet-badges">
                  <LevelBadge level={detail.level} />
                  <Badge variant="outline" className="nc-cat">{detail.messageType}</Badge>
                  <span className="nc-sheet-state">{detail.publishedAt}</span>
                </div>
                <h2 className="nc-sheet-h2">{detail.title}</h2>
                <dl className="nc-meta">
                  <div><dt>接收范围</dt><dd>{audienceLabel(detail)}</dd></div>
                  <div><dt>发布人</dt><dd>{detail.publisher}</dd></div>
                  <div><dt>发布时间</dt><dd>{detail.publishedAt}</dd></div>
                  <div><dt>接收人数</dt><dd>{detail.recipientCount} 人</dd></div>
                </dl>
                <div className="nc-sheet-text">{detail.body}</div>
                <div className="nc-sheet-source">消息 ID：{detail.id}</div>
              </div>
              <div className="nc-sheet-ft">
                <Button variant="outline" className="w-full" onClick={() => setDetailId(null)}>
                  关闭 <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
