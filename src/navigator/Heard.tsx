import { fieldLabel, profileValue, useScreenHeading, type ParseInfo, type QuestionKey } from './view'
import { BARRIER_LABELS } from './i18n'
import type { Removed } from './text'
import { childcareSuggested } from './engine'
import type { Lang, Profile } from './types'
import { Icon, type S } from './ui'


export function Heard({
  t,
  lang,
  profile,
  order,
  parse,
  onChange,
  onChildcare,
  onConfirm,
}: {
  t: S
  lang: Lang
  profile: Profile
  order: QuestionKey[]
  parse: ParseInfo | null
  onChange: (q: QuestionKey) => void
  /** The person's answer to the childcare suggestion. */
  onChildcare: (accept: boolean) => void
  onConfirm: () => void
}) {
  const h = useScreenHeading<HTMLHeadingElement>('heard')
  const removedLabel: Record<Removed, string> = {
    name: t.removedName,
    phone: t.removedPhone,
    email: t.removedEmail,
    id: t.removedId,
  }
  return (
    <section aria-labelledby="nv-h1" className="space-y-5">
      <h1 id="nv-h1" ref={h} tabIndex={-1}>
        {t.heardH1}
      </h1>
      <p>{t.heardBody}</p>

      {parse && (
        <div className={`nv-note ${parse.call.path === 'model' ? 'nv-note-ai' : 'nv-note-rules'} space-y-1`}>
          <p className="flex flex-wrap items-center gap-2">
            <span className={`nv-tag ${parse.call.path === 'model' ? 'nv-tag-ai' : 'nv-tag-id'}`}>
              {parse.call.path === 'model' ? t.aiTag : t.rulesTag}
            </span>
            <span>{parse.call.path === 'model' ? t.readByModel : t.readByRules}</span>
          </p>
          {parse.call.path === 'rules' && parse.call.reason && t.readByRulesWhy[parse.call.reason] && (
            <p className="nv-small">{t.readByRulesWhy[parse.call.reason]}</p>
          )}
          {parse.removed.length > 0 && (
            <p className="nv-small">
              {t.removedBefore} {parse.removed.map((r) => removedLabel[r]).join(', ')}.
            </p>
          )}
        </div>
      )}

      {childcareSuggested(profile) && (
        <div className="nv-suggest" role="group" aria-labelledby="nv-kids-h">
          <p id="nv-kids-h" className="nv-suggest-h">
            {t.kidsH}
          </p>
          <p>{t.kidsQ}</p>
          <div className="nv-suggest-actions">
            <button type="button" className="nv-btn nv-btn-primary nv-btn-small" onClick={() => onChildcare(true)}>
              <Icon name="check" size={16} />
              {t.kidsYes}
            </button>
            <button type="button" className="nv-btn nv-btn-secondary nv-btn-small" onClick={() => onChildcare(false)}>
              {t.kidsNo}
            </button>
          </div>
        </div>
      )}

      <div className="nv-card p-0">
        <ul className="nv-heard-list">
          {order.map((q) => (
            <li key={q} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="nv-muted nv-small">{fieldLabel(q, t)}</p>
                <p className="font-semibold break-words">{profileValue(q, profile, lang, t)}</p>
                {q === 'barriers' && profile.childcareAsk === 'accepted' && profile.barriers.includes('childcare') && (
                  <p className="nv-from-text mt-1">
                    <Icon name="check" size={14} />
                    {BARRIER_LABELS.childcare[lang]}: {t.kidsAccepted.toLowerCase()}
                  </p>
                )}
                {parse?.fromText.includes(q) && (
                  <p className="nv-from-text mt-1">
                    <Icon name="text" size={14} />
                    {t.fromText}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="nv-btn nv-btn-ghost nv-btn-small flex-none"
                onClick={() => onChange(q)}
                aria-label={`${t.change}: ${fieldLabel(q, t)}`}
              >
                {t.change}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="nv-btn nv-btn-primary nv-btn-block" onClick={onConfirm}>
        {t.looksRight}
        <Icon name="arrow" />
      </button>
    </section>
  )
}
