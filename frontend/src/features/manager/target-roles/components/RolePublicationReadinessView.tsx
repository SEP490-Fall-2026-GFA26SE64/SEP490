import * as React from 'react'
import { AlertCircle, CheckCircle2, Loader2, BookOpen } from 'lucide-react'
import { Badge } from '../../../../shared/components/ui/Badge'
import { cn } from '../../../../shared/lib/utils'
import {
  checkRoleReadiness,
} from '../roleReadiness'
import type { TargetRoleModel } from '../../data/ldManagerMockData'
import type { LearningModuleDto } from '../../../../shared/api/learningModuleApi'
import type { BankQuestion } from '../../../../shared/api/questionBankApi'

export interface RolePublicationReadinessViewProps {
  role: TargetRoleModel
  modules: LearningModuleDto[]
  bankQuestions: BankQuestion[]
  isLoading?: boolean
  actor?: 'manager' | 'expert'
  layout?: 'contained' | 'flow'
}

export function RolePublicationReadinessView({
  role,
  modules,
  bankQuestions,
  isLoading = false,
  actor = 'manager',
  layout = 'contained',
}: RolePublicationReadinessViewProps) {
  const flow = layout === 'flow'
  const badgeText = flow ? 'text-xs' : 'text-[10px]'
  const readiness = React.useMemo(() => {
    return checkRoleReadiness(role, modules, bankQuestions)
  }, [role, modules, bankQuestions])

  const {
    levelValidation,
    allLevelsValid,
    skillValidation,
    allSkillsValid,
    isOverallReady,
  } = readiness

  return (
    <div className={cn('p-4 sm:p-5 rounded-xl border border-border bg-card shadow-2xs space-y-4',
      flow ? 'space-y-5 sm:p-6' : 'flex flex-col flex-1 h-full min-h-0')}>
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-border/70">
        <div>
          <div className="flex items-center flex-wrap gap-2">
            <h3 className={cn('text-xs font-bold text-foreground', flow && 'text-[length:var(--text-subsection)] font-semibold')}>
              Publication Readiness &amp; Content Validation
            </h3>
            {isLoading ? (
              <Badge
                variant="outline"
                className={cn(badgeText, 'gap-1 py-0.5 text-muted-foreground')}
              >
                <Loader2 className="h-3 w-3 animate-spin" /> Verifying...
              </Badge>
            ) : isOverallReady ? (
              <Badge variant="success" className={cn(badgeText, 'gap-1 py-0.5')}>
                <CheckCircle2 className="h-3 w-3" />
                {actor === 'expert' ? 'Ready to Submit' : 'Ready to Publish'}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className={cn(badgeText, 'gap-1 py-0.5 bg-amber-500/15 !text-black dark:!text-white border-amber-500/30 font-bold')}
                style={{ color: '#000000' }}
              >
                <AlertCircle className="h-3 w-3 !text-black dark:!text-white" style={{ color: '#000000' }} /> Action Required
              </Badge>
            )}
          </div>
          <p className={cn('text-[11px] text-muted-foreground mt-0.5', flow && 'mt-1 text-sm')}>
            Automated verification of role levels, competencies, learning modules, and question bank coverage.
          </p>
        </div>
      </div>

      {/* 1. Level Architecture Checklist */}
      <div className="shrink-0 space-y-2.5">
        <div className={cn('flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground',
          flow && 'flex-wrap gap-2 text-[length:var(--text-caption)]')}>
          <span className="flex items-center gap-1.5">
            <span className="flex items-center justify-center h-4 w-4 rounded-full bg-muted text-[10px] text-foreground font-semibold">
              1
            </span>
            Role Levels &amp; Competency Coverage
          </span>
          <Badge
            variant={allLevelsValid ? 'success' : 'outline'}
            className={cn(badgeText,
              allLevelsValid
                ? 'py-0 px-2'
                : 'py-0 px-2 bg-amber-500/15 !text-black dark:!text-white border-amber-500/30 font-bold'
            )}
            style={allLevelsValid ? undefined : { color: '#000000' }}
          >
            {levelValidation.filter((l) => l.isReady).length}/{levelValidation.length} Levels Complete
          </Badge>
        </div>

        <div className={cn('grid gap-2.5', flow
          ? 'grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}>
          {levelValidation.map((lv) => (
            <div
              key={lv.level}
              className={cn('p-3 rounded-xl border text-xs transition-all flex flex-col justify-between',
                lv.isReady
                  ? 'bg-success/[0.04] border-success/30 shadow-2xs'
                  : 'bg-muted/20 border-border shadow-2xs hover:border-border/80',
                flow && 'min-w-0 p-4 text-sm')}
            >
              <div className={cn('flex items-center justify-between font-semibold pb-2 border-b border-border/50', flow && 'flex-wrap gap-2')}>
                <span className={cn('text-foreground font-bold', flow ? 'break-words' : 'truncate')}>{lv.level}</span>
                {lv.isReady ? (
                  <Badge variant="success" className={cn(badgeText, 'px-1.5 py-0 font-semibold gap-1', !flow && 'h-4')}>
                    <CheckCircle2 className="h-2.5 w-2.5" /> Ready
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className={cn(badgeText, 'px-1.5 py-0 font-bold gap-1 bg-amber-500/15 !text-black dark:!text-white border-amber-500/30', !flow && 'h-4')}
                    style={{ color: '#000000' }}
                  >
                    <AlertCircle className="h-2.5 w-2.5 !text-black dark:!text-white" style={{ color: '#000000' }} /> Incomplete
                  </Badge>
                )}
              </div>
              <div className={cn('space-y-1.5 pt-2 text-[11.5px]', flow && 'text-[length:var(--text-caption)]')}>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Competencies:</span>
                  <span
                    className={
                      lv.hasCompetency
                        ? 'text-foreground font-semibold'
                        : 'text-destructive font-semibold'
                    }
                  >
                    {lv.compCount > 0 ? `${lv.compCount} configured` : 'None configured'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Micro-skills:</span>
                  <span
                    className={
                      lv.hasMicroSkills
                        ? 'text-foreground font-semibold'
                        : 'text-destructive font-semibold'
                    }
                  >
                    {lv.skillCount > 0 ? `${lv.skillCount} configured` : 'None configured'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Micro-skill Content Checklist */}
      <div className={cn('space-y-2.5 pt-2 border-t border-border/60', flow ? 'pt-4' : 'flex-1 flex flex-col min-h-0')}>
        <div className={cn('shrink-0 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground',
          flow && 'flex-wrap gap-2 text-[length:var(--text-caption)]')}>
          <span className="flex items-center gap-1.5">
            <span className="flex items-center justify-center h-4 w-4 rounded-full bg-muted text-[10px] text-foreground font-semibold">
              2
            </span>
            Learning Modules &amp; Question Bank Coverage
          </span>
          <Badge
            variant={allSkillsValid ? 'success' : 'outline'}
            className={cn(badgeText,
              allSkillsValid
                ? 'py-0 px-2'
                : 'py-0 px-2 bg-amber-500/15 !text-black dark:!text-white border-amber-500/30 font-bold'
            )}
            style={allSkillsValid ? undefined : { color: '#000000' }}
          >
            {skillValidation.filter((s) => s.isReady).length}/{skillValidation.length} Skills Covered
          </Badge>
        </div>

        {skillValidation.length === 0 ? (
          <div className="py-5 px-4 rounded-xl bg-muted/20 border border-dashed border-border/80 text-center flex flex-col items-center justify-center gap-1.5 flex-1 min-h-[140px]">
            <div className="h-8 w-8 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-foreground">No micro-skills configured yet</p>
            <p className="text-[11px] text-muted-foreground max-w-sm">
              Configure micro-skills for each role level to verify learning module and question bank readiness here.
            </p>
          </div>
        ) : (
          <div className={cn('space-y-1.5', flow ? 'space-y-2' : 'flex-1 min-h-[140px] overflow-y-auto pr-1 [scrollbar-gutter:stable]')}>
            {skillValidation.map((sv) => (
              <div
                key={JSON.stringify([sv.levelName, sv.skillId])}
                className={cn('p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2.5',
                  sv.isReady
                    ? 'bg-background border-border shadow-2xs'
                    : 'bg-destructive/5 border-destructive/25',
                  flow && 'flex-wrap px-4 py-3 text-sm')}
              >
                <div className={cn('min-w-0', flow ? 'flex-1 break-words' : 'truncate')}>
                  <span className={cn('font-semibold text-foreground block', !flow && 'truncate')}>
                    {sv.skillName}
                  </span>
                  {sv.levelName && (
                    <span className={cn('text-[10.5px] text-muted-foreground', flow && 'text-[length:var(--text-caption)]')}>
                      Level: {sv.levelName}
                    </span>
                  )}
                </div>
                <div className={cn('flex items-center gap-1.5', flow ? 'flex-wrap' : 'shrink-0')}>
                  <Badge
                    variant={sv.hasModule ? 'outline' : 'destructive'}
                    className={cn(badgeText, 'py-0.5 px-2 gap-1 font-medium', sv.hasModule && 'text-foreground border-border bg-muted/40')}
                  >
                    {sv.hasModule ? '✓ Module' : '✗ No Module'}
                  </Badge>
                  <Badge
                    variant={sv.hasQuestions ? 'outline' : 'destructive'}
                    className={cn(badgeText, 'py-0.5 px-2 gap-1 font-medium', sv.hasQuestions && 'text-foreground border-border bg-muted/40')}
                  >
                    {sv.hasQuestions ? '✓ Question Bank' : '✗ No Questions'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
