import { Briefcase, Layers } from 'lucide-react'
import { Badge } from '../../../../shared/components/ui/Badge'
import { Button } from '../../../../shared/components/ui/Button'
import { Dialog, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '../../../../shared/components/ui/Dialog'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import type { CompetencyModel, MicroSkillModel, TargetRoleModel } from '../../data/ldManagerMockData'

interface TargetRoleDetailsDialogProps {
  role: TargetRoleModel | null
  competencies: CompetencyModel[]
  microSkills: MicroSkillModel[]
  onClose: () => void
}

export function TargetRoleDetailsDialog({
  role,
  competencies,
  microSkills,
  onClose,
}: TargetRoleDetailsDialogProps) {
  const { language } = useTranslation()
  const copy = (en: string, vi: string) => (language === 'vi' ? vi : en)

  if (!role) return null

  const rawStatus = String(role.status || 'DRAFT').toUpperCase()
  const levels: string[] = Array.isArray(role.levels) && role.levels.length > 0
    ? role.levels
    : Array.from(
        new Set([
          ...Object.keys(role.levelCompetencies || {}),
          ...(role.skillTargets || []).map((st) => st.level).filter((lvl): lvl is string => Boolean(lvl)),
        ])
      )

  return (
    <Dialog
      open={Boolean(role)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      className="max-w-5xl w-full max-h-[90vh] flex flex-col p-6 overflow-hidden"
    >
      <DialogHeader className="shrink-0 mb-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                <span>{copy('Target Role Details', 'Chi tiết Vai trò mục tiêu')}: {role.title}</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                  {role.code} • v{role.version || '1.0'}
                </span>
              </DialogTitle>
            </div>
          </div>
          <Badge
            variant={
              rawStatus === 'PUBLISHED' || rawStatus === 'ACTIVE'
                ? 'success'
                : rawStatus === 'REJECTED'
                ? 'destructive'
                : 'warning'
            }
            className="font-bold text-xs"
          >
            {rawStatus}
          </Badge>
        </div>
      </DialogHeader>

      <DialogBody className="flex-1 overflow-y-auto space-y-4 pr-1">
        <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
          <div className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
            {copy('Role Overview', 'Tổng quan vai trò')}
          </div>
          <p className="text-xs text-foreground leading-relaxed">
            {role.description || copy('No description provided.', 'Chưa có mô tả.')}
          </p>
          {role.department && (
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{copy('Department', 'Phòng ban')}:</span> {role.department}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Layers className="h-4 w-4 text-primary" />
            <span>{copy('Proficiency Levels & Requirements', 'Các cấp độ & Yêu cầu năng lực')}</span>
          </div>
          {levels.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              {copy('No proficiency levels configured for this role.', 'Chưa cấu hình cấp độ cho vai trò này.')}
            </p>
          ) : (
            levels.map((lvl) => {
              const compIds = role.levelCompetencies?.[lvl] || []
              const resolvedComps = compIds.map((cid) => {
                const match = competencies.find((c) => c.id === cid || c.code === cid)
                return { id: cid, code: match?.code || cid, name: match?.name || cid }
              })
              const lvlSkills = (role.skillTargets || []).filter(
                (st) => st.level?.toLowerCase() === lvl.toLowerCase()
              )
              return (
                <div key={lvl} className="rounded-xl border border-border bg-card p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-foreground">{lvl}</span>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{resolvedComps.length} {copy('competencies', 'năng lực')}</span>
                      <span>•</span>
                      <span>{lvlSkills.length} {copy('skills', 'kỹ năng')}</span>
                    </div>
                  </div>
                  {resolvedComps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {resolvedComps.map((c) => (
                        <Badge key={c.id} variant="secondary" className="text-[11px] font-medium">
                          <span className="font-mono font-bold mr-1">{c.code}</span>
                          {c.name !== c.code ? `— ${c.name}` : ''}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {lvlSkills.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {lvlSkills.map((st, idx) => {
                        const sk = microSkills.find((s) => s.id === st.skillId || s.code === st.skillCode)
                        return (
                          <div
                            key={`${st.skillId || st.skillCode}-${idx}`}
                            className="rounded-lg border border-border/70 bg-muted/20 px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2"
                          >
                            <span className="font-medium text-foreground truncate">
                              <span className="font-mono font-bold text-primary mr-1">{sk?.code || st.skillCode || st.skillId}</span>
                              {sk?.name || st.skillName || ''}
                            </span>
                            {st.requiredKnowledgeLevels && st.requiredKnowledgeLevels.length > 0 && (
                              <Badge variant="outline" className="text-[9px] shrink-0">
                                {st.requiredKnowledgeLevels.join(', ')}
                              </Badge>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </DialogBody>

      <DialogFooter className="shrink-0 pt-3 border-t border-border">
        <Button variant="outline" size="sm" onClick={onClose}>
          {copy('Close', 'Đóng')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
