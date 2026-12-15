import { useRef, useState, type KeyboardEvent } from 'react'
import { useLandingContent } from '@/features/landing/privyContent'
import secure from './secure.png'
import modular from './modular.png'
import scale from './scale.png'
import primitives from './primitives.png'

const pictures = [secure, modular, scale, primitives]
export default function DeveloperAndEnterprise() {
  const { method } = useLandingContent()
  const [active, setActive] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = method.items.length
    const keys: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: count - 1,
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    const next = (keys[event.key] + count) % count
    setActive(next)
    buttons.current[next]?.focus()
  }
  return (
    <section className="capabilities" id="nguyen-tac" aria-labelledby="capabilities-title">
      <div className="capabilities-inner">
        <div className="illustration" aria-hidden="true">
          <img
            key={active}
            src={pictures[active]}
            loading="lazy"
            alt=""
            className={active < 2 ? 'visible tall' : 'visible'}
            draggable="false"
          />
        </div>
        <div className="content">
          <h2 id="capabilities-title">
            <span>{method.heading}</span>
            <br />
            {method.emphasis}
          </h2>
          <div className="accordion">
            {method.items.map(([title, description], i) => (
              <div key={title} className={'capability' + (active === i ? ' active' : '')}>
                <h3>
                  <button
                    type="button"
                    ref={(el) => {
                      buttons.current[i] = el
                    }}
                    aria-expanded={active === i}
                    aria-controls={'description-' + i}
                    onPointerMove={(event) => {
                      // Cuộn do phím Home/End cũng có thể làm con trỏ đi vào một hàng.
                      if (event.pointerType === 'mouse' && (event.movementX || event.movementY))
                        setActive(i)
                    }}
                    onClick={() => setActive(i)}
                    onKeyDown={(event) => handleKey(event, i)}
                  >
                    {title}
                  </button>
                </h3>
                <div className="description" id={'description-' + i} aria-hidden={active !== i}>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
