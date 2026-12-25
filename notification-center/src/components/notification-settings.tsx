/**
 * 通知设置 · 方案 A（单卡行式列表）
 * 一级：一张卡片 6 行 —— 通知成员、机器通知、运营通知、订单通知、工单通知、平台通知。
 * 成员与分类分开维护；四类通知行内提供开启/关闭与进入；平台通知常开锁定不可进入。
 * 二级：通知成员管理（成员 + 角色 + email + 电话 + 站内信/APP/小程序），
 *       以及四类通知的通知方式（站内信/APP/小程序）、接收时段/频率、子项目启用。
 */
import { useState } from "react"
import {
  ChevronLeft, ChevronRight, Cpu, Lock, Megaphone,
  ShieldCheck, ShoppingBag, Ticket, UsersRound,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  ACCOUNTS, CATEGORIES, CHANNEL_KEYS, CHANNEL_LABELS, FREQUENCY_LABELS, WINDOW_LABELS,
  defaultChannels, loadSettings, saveSettings,
  type CategoryKey, type CategoryRule, type ChannelKey, type DetailCategoryKey,
  type Frequency, type NotificationSettingsState, type TimeWindow,
} from "@/data/notification-settings"

const clone = (s: NotificationSettingsState): NotificationSettingsState =>
  JSON.parse(JSON.stringify(s)) as NotificationSettingsState

const MEMBERS = ACCOUNTS.filter((a) => a.tenant === "current")
const ROW_ICONS: Record<CategoryKey | "members", typeof UsersRound> = {
  members: UsersRound,
  machine: Cpu,
  operations: Megaphone,
  order: ShoppingBag,
  workorder: Ticket,
  platform: ShieldCheck,
}

type Page = "list" | "members" | DetailCategoryKey

export function NotificationSettings() {
  const initial = () => loadSettings()
  const [state, setState] = useState<NotificationSettingsState>(initial)
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial()))
  const [page, setPage] = useState<Page>("list")
  const dirty = JSON.stringify(state) !== baseline

  const toggleCategory = (key: CategoryKey) => {
    const def = CATEGORIES.find((c) => c.key === key)
    if (def?.locked) return
    setState((prev) => ({
      ...prev,
      rules: { ...prev.rules, [key]: { ...prev.rules[key], on: !prev.rules[key].on } },
    }))
  }

  const toggleMember = (id: string) => {
    if (id === "a1") return
    setState((prev) => ({
      ...prev,
      recipients: prev.recipients.includes(id)
        ? prev.recipients.filter((x) => x !== id)
        : [...prev.recipients, id],
    }))
  }

  const toggleMemberChannel = (id: string, channel: ChannelKey) => {
    if (!state.recipients.includes(id)) return
    setState((prev) => ({
      ...prev,
      memberChannels: {
        ...prev.memberChannels,
        [id]: {
          ...prev.memberChannels[id],
          [channel]: !prev.memberChannels[id][channel],
        },
      },
    }))
  }

  const toggleChannel = (key: DetailCategoryKey, channel: ChannelKey) => {
    setState((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        [key]: {
          ...prev.rules[key],
          channels: { ...prev.rules[key].channels, [channel]: !prev.rules[key].channels[channel] },
        },
      },
    }))
  }

  const updateCategory = (key: DetailCategoryKey, patch: Partial<Pick<CategoryRule, "window" | "from" | "to" | "frequency">>) => {
    setState((prev) => ({
      ...prev,
      rules: { ...prev.rules, [key]: { ...prev.rules[key], ...patch } },
    }))
  }

  const toggleItem = (key: DetailCategoryKey, itemId: string) => {
    setState((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        [key]: {
          ...prev.rules[key],
          items: {
            ...prev.rules[key].items,
            [itemId]: { on: !prev.rules[key].items[itemId].on },
          },
        },
      },
    }))
  }

  const discard = () => {
    setState(clone(JSON.parse(baseline) as NotificationSettingsState))
    toast.success("已放弃更改")
  }

  const save = () => {
    if (!dirty) { toast("没有需要保存的更改"); return }
    saveSettings(state)
    setBaseline(JSON.stringify(state))
    toast.success("已保存")
  }

  const detailDef = page !== "list" && page !== "members"
    ? CATEGORIES.find((c) => c.key === page) ?? null
    : null
  const activeMemberCount = MEMBERS.filter((m) => state.recipients.includes(m.id)).length

  return (
    <div className={"ns-page nc-page" + (page === "members" ? " ns-members-page" : "")}>
      {page === "members" ? (
        <>
          <button type="button" className="ns-back" onClick={() => setPage("list")}>
            <ChevronLeft className="size-3.5" />返回
          </button>
          <div className="ns-h1">
            通知成员
            {dirty && <span className="ns-dirty"><i />未保存</span>}
          </div>
          <section className="ns-section">
            <Card className="ring-0 ns-card py-0 gap-0">
              <Table className="ns-table ns-members-table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="ns-item-name">成员</TableHead>
                    <TableHead>角色</TableHead>
                    <TableHead>email</TableHead>
                    <TableHead>电话</TableHead>
                    {CHANNEL_KEYS.map((ch) => (
                      <TableHead key={ch} className="ns-chan">{CHANNEL_LABELS[ch]}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MEMBERS.map((m) => {
                    const checked = state.recipients.includes(m.id)
                    const channels = state.memberChannels[m.id] ?? defaultChannels()
                    return (
                      <TableRow key={m.id} className={checked ? "" : "is-muted"}>
                        <TableCell>
                          <div className="ns-member-cell">
                            <Checkbox
                              checked={checked}
                              disabled={!!m.isDefault}
                              onCheckedChange={() => toggleMember(m.id)}
                              aria-label={`选择${m.name}`}
                            />
                            <span className="ns-avatar" aria-hidden="true">{m.name.slice(0, 1)}</span>
                            <span className="ns-item-name">{m.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="ns-muted">{m.role}</TableCell>
                        <TableCell className="ns-muted">{m.email}</TableCell>
                        <TableCell className="ns-muted ns-phone">{m.phone}</TableCell>
                        {CHANNEL_KEYS.map((ch) => (
                          <TableCell key={ch} className="ns-chan">
                            <Checkbox
                              checked={channels[ch]}
                              disabled={!checked}
                              onCheckedChange={() => toggleMemberChannel(m.id, ch)}
                              aria-label={`${m.name}${CHANNEL_LABELS[ch]}`}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </Card>
          </section>
        </>
      ) : detailDef ? (
        <>
          <button type="button" className="ns-back" onClick={() => setPage("list")}>
            <ChevronLeft className="size-3.5" />返回
          </button>
          <div className="ns-h1">
            {detailDef.title}
            {dirty && <span className="ns-dirty"><i />未保存</span>}
          </div>
          <section className="ns-section">
            <Card className="ring-0 ns-card ns-channels py-0 gap-0">
              <div className="ns-ch-title">通知方式</div>
              {CHANNEL_KEYS.map((ch) => (
                <div key={ch} className="ns-ch-row">
                  <span>{CHANNEL_LABELS[ch]}</span>
                  <Switch
                    checked={state.rules[detailDef.key as DetailCategoryKey].channels[ch]}
                    onCheckedChange={() => toggleChannel(detailDef.key as DetailCategoryKey, ch)}
                    aria-label={`${CHANNEL_LABELS[ch]}开关`}
                  />
                </div>
              ))}
            </Card>
          </section>

          <section className="ns-section">
            <Card className="ring-0 ns-card ns-sched py-0 gap-0">
              <div className="ns-sched-row">
                <span>接收时段</span>
                <div className="ns-inline">
                  <select
                    className="ns-mini-select"
                    value={state.rules[detailDef.key as DetailCategoryKey].window}
                    onChange={(e) => updateCategory(detailDef.key as DetailCategoryKey, { window: e.target.value as TimeWindow })}
                  >
                    {(Object.keys(WINDOW_LABELS) as TimeWindow[]).map((w) => (
                      <option key={w} value={w}>{WINDOW_LABELS[w]}</option>
                    ))}
                  </select>
                  {state.rules[detailDef.key as DetailCategoryKey].window === "custom" && (
                    <span className="ns-time-range">
                      <input
                        type="time"
                        className="ns-time-input"
                        value={state.rules[detailDef.key as DetailCategoryKey].from}
                        onChange={(e) => updateCategory(detailDef.key as DetailCategoryKey, { from: e.target.value })}
                      />
                      <span className="ns-muted">至</span>
                      <input
                        type="time"
                        className="ns-time-input"
                        value={state.rules[detailDef.key as DetailCategoryKey].to}
                        onChange={(e) => updateCategory(detailDef.key as DetailCategoryKey, { to: e.target.value })}
                      />
                    </span>
                  )}
                </div>
              </div>
              <div className="ns-sched-row">
                <span>接收频率</span>
                <select
                  className="ns-mini-select"
                  value={state.rules[detailDef.key as DetailCategoryKey].frequency}
                  onChange={(e) => updateCategory(detailDef.key as DetailCategoryKey, { frequency: e.target.value as Frequency })}
                >
                  {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((f) => (
                    <option key={f} value={f}>{FREQUENCY_LABELS[f]}</option>
                  ))}
                </select>
              </div>
            </Card>
          </section>

          <section className="ns-section">
            <Card className="ring-0 ns-card py-0 gap-0">
              <Table className="ns-table ns-detail-table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="ns-item-name">子项目</TableHead>
                    <TableHead className="ns-right" style={{ width: "80px" }}>启用</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailDef.items?.map((it) => {
                    const rule = state.rules[detailDef.key as DetailCategoryKey].items[it.id]
                    return (
                      <TableRow key={it.id} className={rule.on ? "" : "is-muted"}>
                        <TableCell className="ns-item-name">{it.name}</TableCell>
                        <TableCell className="ns-right">
                          <Switch
                            checked={rule.on}
                            onCheckedChange={() => toggleItem(detailDef.key as DetailCategoryKey, it.id)}
                            aria-label={`${it.name}开关`}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </Card>
          </section>
        </>
      ) : (
        <>
          <div className="ns-h1">
            通知设置
            {dirty && <span className="ns-dirty"><i />未保存</span>}
          </div>
          <Card className="ring-0 ns-list py-0 gap-0">
            <div
              className="ns-row"
              role="button"
              tabIndex={0}
              aria-label="进入通知成员"
              onClick={() => setPage("members")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPage("members") }
              }}
            >
              <span className="ns-row-icon"><UsersRound className="size-[18px]" strokeWidth={1.8} /></span>
              <span className="ns-row-title">通知成员</span>
              <span className="ns-row-actions">
                <span className="ns-row-count">{activeMemberCount} 人</span>
                <ChevronRight className="size-4 ns-row-chev" />
              </span>
            </div>
            {CATEGORIES.map((cat) => {
              const Icon = ROW_ICONS[cat.key]
              const rule = state.rules[cat.key]
              const locked = !!cat.locked
              return (
                <div key={cat.key}>
                  <Separator />
                  <div
                    className={`ns-row${locked ? " is-locked" : (rule.on ? "" : " is-off")}`}
                    role={locked ? undefined : "button"}
                    tabIndex={locked ? undefined : 0}
                    aria-label={locked ? cat.title : `进入${cat.title}`}
                    onClick={() => { if (!locked) setPage(cat.key as DetailCategoryKey) }}
                    onKeyDown={(e) => {
                      if (!locked && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault()
                        setPage(cat.key as DetailCategoryKey)
                      }
                    }}
                  >
                    <span className="ns-row-icon"><Icon className="size-[18px]" strokeWidth={1.8} /></span>
                    <span className="ns-row-title">{cat.title}</span>
                    <span className="ns-row-actions">
                      {locked ? (
                        <>
                          <span onClick={(e) => e.stopPropagation()}>
                            <Switch checked disabled aria-label={`${cat.title}开关`} />
                          </span>
                          <Lock className="size-3.5 ns-row-lock" />
                        </>
                      ) : (
                        <>
                          <span onClick={(e) => e.stopPropagation()}>
                            <Switch
                              checked={rule.on}
                              onCheckedChange={() => toggleCategory(cat.key)}
                              aria-label={`${cat.title}开关`}
                            />
                          </span>
                          <ChevronRight className="size-4 ns-row-chev" />
                        </>
                      )}
                    </span>
                  </div>
                </div>
              )
            })}
          </Card>
        </>
      )}

      <div className="ns-actions">
        <Button variant="secondary" size="lg" onClick={discard}>放弃</Button>
        <Button size="lg" onClick={save}>保存</Button>
      </div>
    </div>
  )
}
