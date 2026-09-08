import { useEffect, useMemo, useState } from 'react'
import { CalendarHeart, ChevronLeft, ChevronRight, HeartHandshake, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { MoodPicker, PageHeader, Surface } from '@/components/community/CommunityUI'
import { listMoods, localDateKey, saveMood } from '@/services/community'
import { moodMeta, type MoodRecord, type MoodValue } from '@/types/community'

export default function Humor() {
  const [moods, setMoods] = useState<MoodRecord[]>([])
  const [cursor, setCursor] = useState(() => new Date())
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    listMoods()
      .then(setMoods)
      .catch(() => toast.error('Não foi possível carregar seu histórico de humor.'))
  }, [])
  const today = moods.find((mood) => mood.date.slice(0, 10) === localDateKey())
  const year = cursor.getFullYear(),
    month = cursor.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: days }, (_, index) => index + 1),
  ]
  const monthMoods = moods.filter((mood) => {
    const d = new Date(mood.date)
    return d.getUTCFullYear() === year && d.getUTCMonth() === month
  })
  const distribution = (Object.keys(moodMeta) as MoodValue[]).map((key) => ({
    key,
    count: monthMoods.filter((item) => item.mood === key).length,
  }))
  const average = monthMoods.length
    ? monthMoods.reduce((sum, item) => sum + moodMeta[item.mood].score, 0) / monthMoods.length
    : 0
  const moodByDay = useMemo(
    () => new Map(monthMoods.map((mood) => [new Date(mood.date).getUTCDate(), mood])),
    [monthMoods],
  )
  const register = async (mood: MoodValue, note: string) => {
    setSaving(true)
    try {
      const saved = await saveMood(mood, note)
      setMoods((items) => [
        ...items.filter((item) => item.date.slice(0, 10) !== saved.date.slice(0, 10)),
        saved,
      ])
      toast.success('Humor registrado! Cuide-se com carinho. 💜')
    } catch {
      toast.error('Não foi possível salvar seu humor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="SEU BEM-ESTAR IMPORTA"
        title="Humor"
        description="Observe seus sentimentos ao longo do tempo e encontre um ritmo de estudos que também respeite você."
        action={
          <span className="soft-badge">
            <HeartHandshake className="mr-1 h-4 w-4" />
            Check-in diário
          </span>
        }
      />
      <div className="mood-page-grid">
        <Surface className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="overline">CALENDÁRIO DO HUMOR</p>
              <h2 className="mt-1 text-xl font-black capitalize">
                {cursor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </h2>
            </div>
            <div className="flex gap-1">
              <Button
                size="icon"
                variant="outline"
                className="h-9 w-9 rounded-full"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-9 w-9 rounded-full"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="mood-calendar">
            <div className="mood-weekdays">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="mood-days">
              {cells.map((day, index) =>
                day ? (
                  <span
                    className={
                      localDateKey() ===
                      `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                        ? 'today'
                        : ''
                    }
                    key={index}
                  >
                    <small>{day}</small>
                    {moodByDay.get(day) ? (
                      <b title={moodMeta[moodByDay.get(day)!.mood].label}>
                        {moodMeta[moodByDay.get(day)!.mood].emoji}
                      </b>
                    ) : (
                      <i />
                    )}
                  </span>
                ) : (
                  <span key={index} />
                ),
              )}
            </div>
          </div>
        </Surface>
        <div className="space-y-5">
          <Surface className="p-5">
            <h2 className="section-title">
              <CalendarHeart />
              Registrar humor de hoje
            </h2>
            <p className="mb-5 mt-1 text-xs text-muted-foreground">
              {today
                ? 'Você pode ajustar seu registro quando quiser.'
                : 'Como você está se sentindo neste momento?'}
            </p>
            <MoodPicker
              initialMood={today?.mood}
              initialNote={today?.note}
              saving={saving}
              onSave={register}
            />
          </Surface>
          <Surface className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="section-title">
                <TrendingUp />
                Tendência média
              </h2>
              <strong className="text-2xl font-black text-violet-600">
                {average ? average.toFixed(1) : '—'}
                <small className="text-xs text-muted-foreground">/5</small>
              </strong>
            </div>
            <div className="mt-5 space-y-3">
              {distribution.map(({ key, count }) => (
                <div key={key} className="mood-bar-row">
                  <span>
                    {moodMeta[key].emoji} {moodMeta[key].label}
                  </span>
                  <i>
                    <b
                      style={{
                        width: `${monthMoods.length ? (count / monthMoods.length) * 100 : 0}%`,
                        background: moodMeta[key].color,
                      }}
                    />
                  </i>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    </div>
  )
}
