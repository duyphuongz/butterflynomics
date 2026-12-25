import { useSession } from '@/features/auth'
import { useLandingContent } from '@/features/landing/privyContent'
import { AccountLink } from '@/sections/AccountLink'
import top from './border-top.png'
import bottom from './border-bottom.png'

export default function GetStarted() {
  const { invitation, intro } = useLandingContent()
  const session = useSession()
  const body =
    session.status !== 'authenticated'
      ? invitation.body
      : session.user.role === 'ADMIN'
        ? invitation.signedInAdmin
        : invitation.signedIn
  return (
    <section className="get-started" id="bat-dau" aria-labelledby="cta-heading">
      <div className="pattern pattern-top" aria-hidden="true">
        <img src={top} alt="" loading="lazy" />
      </div>
      <div className="cta-content">
        <div className="cta-inner">
          <div className="cta-copy">
            <h2 id="cta-heading">
              {invitation.title}
              <br />
              <span>{invitation.emphasis}</span>
            </h2>
            <p>{body}</p>
          </div>
          <div className="cta-actions">
            <AccountLink className="button primary" />
            <a href="#bao-cao" className="button secondary">
              {intro.sample}
            </a>
          </div>
        </div>
      </div>
      <div className="pattern pattern-bottom" aria-hidden="true">
        <img src={bottom} alt="" loading="lazy" />
      </div>
    </section>
  )
}
