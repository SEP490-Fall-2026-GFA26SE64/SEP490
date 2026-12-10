import * as React from 'react'
import { Heading } from '../typography/Heading'
import { cn } from '../../lib/utils'

export interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  actions?: React.ReactNode
  forceShowTitle?: boolean
  hideTitle?: boolean
}

export function PageHeader({
  title,
  description,
  icon,
  actions,
  className,
  forceShowTitle = true,
  hideTitle = false,
  ...props
}: PageHeaderProps) {
  if (!title && !description && !actions) {
    return null
  }

  if (forceShowTitle && !hideTitle) {
    return (
      <div
        data-page-header=""
        className={cn(
          'flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-2xs',
          className
        )}
        {...props}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          {icon && (
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-secondary text-primary">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            {title && (
              <Heading level={1} size="page" className="leading-tight tracking-tight">
                {title}
              </Heading>
            )}
            {description && (
              <p className="mt-1 text-sm text-muted-foreground max-w-3xl leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex items-center gap-2 self-start md:self-center flex-wrap shrink-0">
            {actions}
          </div>
        )}
      </div>
    )
  }

  if (!actions) {
    if (title) {
      return <h1 className="sr-only">{title}</h1>
    }
    return null
  }

  return (
    <div
      className={cn(
        'w-full flex items-center justify-end gap-3 flex-wrap pb-2 pt-1',
        className
      )}
      {...props}
    >
      {title && <h1 className="sr-only">{title}</h1>}
      {actions}
    </div>
  )
}
