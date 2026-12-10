export type LessonItem = {
  id: string
  title: string
  order: number
  duration_minutes: number
  track?: string
  module_id?: string
  index: number
}

export type ModuleItem = {
  id: string
  title: string
  order: number
  badge_label?: string
  icon?: string
}
