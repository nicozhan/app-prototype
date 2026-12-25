/**
 * PRD 9.5「系统消息：新建 / 发布」+ SM-002～008
 * 标题（1–100）、类型、L1/L2/L3、全平台/指定租户、正文、发布预览、必填校验。
 * 发布成功后由上层调用 publishMessage：解析接收人 → 生成独立 UNREAD 记录 → 回流通知列表。
 */
import { useMemo, useState } from "react"
import { ArrowLeft, Check, Eye, Megaphone } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  LEVELS, LEVEL_HINT, MESSAGE_TYPES, TENANTS,
  type MessageDraft, type MessageType,
} from "@/data/system-messages"
import type { Level } from "@/data/notifications"

type Props = {
  onBack: () => void
  onPublish: (draft: MessageDraft) => void
}

const EMPTY: MessageDraft = {
  title: "", messageType: "公告", level: "L2", audience: "ALL", tenants: [], body: "",
}

export function SystemMessageEditor({ onBack, onPublish }: Props) {
  const [draft, setDraft] = useState<MessageDraft>(EMPTY)
  const [errors, setErrors] = useState<string[]>([])
  const [preview, setPreview] = useState(false)

  const patch = (p: Partial<MessageDraft>) => { setDraft((d) => ({ ...d, ...p })); setErrors([]) }

  const validate = (): string[] => {
    const list: string[] = []
    if (!draft.title.trim()) list.push("请填写消息标题")
    else if (draft.title.trim().length > 100) list.push("消息标题不能超过 100 字符")
    if (!draft.body.trim()) list.push("请填写消息正文")
    if (draft.audience === "TENANTS" && draft.tenants.length === 0) list.push("请至少选择一个租户")
    return list
  }

  const previewBadges = useMemo(() => ({
    level: draft.level,
    type: draft.messageType,
    audience: draft.audience === "ALL" ? "全平台租户" : `指定租户 · ${draft.tenants.join("、") || "未选择"}`,
  }), [draft])

  const handlePublish = () => {
    const errs = validate()
    if (errs.length) { setErrors(errs); return }
    onPublish({ ...draft, title: draft.title.trim(), body: draft.body.trim() })
  }

  const toggleTenant = (name: string) => {
    const next = draft.tenants.includes(name)
      ? draft.tenants.filter((t) => t !== name)
      : [...draft.tenants, name]
    patch({ tenants: next })
  }

  return (
    <div className="nc-page">
      <div className="nc-head sm-editor-head">
        <div className="sm-back-wrap">
          <Button variant="ghost" size="sm" className="sm-back" onClick={onBack}>
            <ArrowLeft className="size-3.5" /> 返回系统消息
          </Button>
          <div className="nc-eyebrow">NEW SYSTEM MESSAGE</div>
          <h1 className="nc-h1">新建系统消息</h1>
          <div className="nc-sub">填写内容并选择接收范围，发布后为范围内用户创建未读通知</div>
        </div>
      </div>

      <Card className="nc-card sm-editor-card">
        <div className="sm-form">
          <div className="sm-field">
            <label className="sm-label" htmlFor="smTitle">消息标题 <span className="sm-req">*</span></label>
            <input id="smTitle" className="sm-input" maxLength={100} value={draft.title}
              placeholder="请输入消息标题（1–100 字符）" onChange={(e) => patch({ title: e.target.value })} />
            <div className="sm-hint">{draft.title.length} / 100</div>
          </div>

          <div className="sm-row">
            <div className="sm-field">
              <label className="sm-label" htmlFor="smType">消息类型 <span className="sm-req">*</span></label>
              <select id="smType" className="sm-input sm-select" value={draft.messageType}
                onChange={(e) => patch({ messageType: e.target.value as MessageType })}>
                {MESSAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="sm-field">
              <label className="sm-label" htmlFor="smLevel">消息等级 <span className="sm-req">*</span></label>
              <select id="smLevel" className="sm-input sm-select" value={draft.level}
                onChange={(e) => patch({ level: e.target.value as Level })}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <div className="sm-hint">{LEVEL_HINT[draft.level]}</div>
            </div>
          </div>

          <div className="sm-field">
            <span className="sm-label">接收范围 <span className="sm-req">*</span></span>
            <div className="sm-radios">
              <label className="sm-radio">
                <input type="radio" name="smAudience" checked={draft.audience === "ALL"}
                  onChange={() => patch({ audience: "ALL", tenants: [] })} />
                全平台租户
              </label>
              <label className="sm-radio">
                <input type="radio" name="smAudience" checked={draft.audience === "TENANTS"}
                  onChange={() => patch({ audience: "TENANTS" })} />
                指定租户
              </label>
            </div>
            {draft.audience === "ALL" ? (
              <div className="sm-disabled-hint">全平台租户模式下无需选择租户；发布后向所有租户解析接收人。</div>
            ) : (
              <div className="sm-tenants">
                {TENANTS.map((t) => (
                  <button key={t} type="button" className="sm-tenant"
                    data-on={draft.tenants.includes(t)} onClick={() => toggleTenant(t)}>
                    {draft.tenants.includes(t) && <Check className="size-3" />} {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sm-field">
            <label className="sm-label" htmlFor="smBody">消息正文 <span className="sm-req">*</span></label>
            <textarea id="smBody" className="sm-input sm-textarea" value={draft.body}
              placeholder="输入公告内容……" onChange={(e) => patch({ body: e.target.value })} />
          </div>

          <div className="sm-preview">
            <div className="sm-preview-hd">发布预览</div>
            <div className="sm-preview-badges">
              <span className={`nc-level ${draft.level === "L1" ? "border-destructive/20 bg-destructive/10 text-destructive" : draft.level === "L2" ? "border-primary/20 bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"}`}>
                {previewBadges.level}
              </span>
              <Badge variant="outline" className="nc-cat">{previewBadges.type}</Badge>
            </div>
            <div className="sm-preview-title">{draft.title || "消息标题"}</div>
            <div className="sm-preview-body">{draft.body ? (draft.body.length > 110 ? `${draft.body.slice(0, 110)}…` : draft.body) : "消息正文摘要……"}</div>
            <div className="sm-preview-audience">接收范围：{previewBadges.audience}</div>
          </div>

          {errors.length > 0 && (
            <div className="sm-errors" role="alert">
              {errors.map((e) => <div key={e}>· {e}</div>)}
            </div>
          )}
        </div>

        <div className="sm-actions">
          <span className="sm-actions-note">发布后不可编辑或撤回（P0 范围）</span>
          <Button variant="outline" size="sm" onClick={onBack}>取消</Button>
          <Button variant="outline" size="sm" onClick={() => setPreview(true)}><Eye className="size-3.5" /> 预览</Button>
          <Button size="sm" onClick={handlePublish}><Megaphone className="size-3.5" /> 发布</Button>
        </div>
      </Card>

      <Sheet open={preview} onOpenChange={setPreview}>
        <SheetContent side="right" className="nc-sheet">
          <SheetHeader className="nc-sheet-hd">
            <SheetTitle className="nc-sheet-title">发布预览</SheetTitle>
            <SheetDescription>确认标题、类型、等级、接收范围与正文后返回发布</SheetDescription>
          </SheetHeader>
          <div className="nc-sheet-body">
            <div className="nc-sheet-badges">
              <span className={`nc-level ${draft.level === "L1" ? "border-destructive/20 bg-destructive/10 text-destructive" : draft.level === "L2" ? "border-primary/20 bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"}`}>
                {previewBadges.level}
              </span>
              <Badge variant="outline" className="nc-cat">{previewBadges.type}</Badge>
            </div>
            <h2 className="nc-sheet-h2">{draft.title || "消息标题"}</h2>
            <dl className="nc-meta">
              <div><dt>接收范围</dt><dd>{previewBadges.audience}</dd></div>
              <div><dt>消息等级</dt><dd>{draft.level} · {LEVEL_HINT[draft.level].split(" · ")[0]}</dd></div>
            </dl>
            <div className="nc-sheet-text">{draft.body || "消息正文摘要……"}</div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
