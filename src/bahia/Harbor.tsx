import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { startShow } from './harbor/show'

export type HarborControl = { replay: () => void }

type HarborProps = {
  reduced: boolean
  paused: boolean
  ref: Ref<HarborControl>
  onFinish: () => void
}

export function Harbor({ reduced, paused, ref, onFinish }: HarborProps) {
  const painting = useRef<HTMLImageElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  const show = useRef<ReturnType<typeof startShow>>(undefined)

  useImperativeHandle(ref, () => ({ replay: () => show.current?.replay() }), [])
  useEffect(() => {
    const hero = painting.current?.closest<HTMLElement>('.b-hero')
    if (reduced || !hero || !painting.current || !surface.current || !sky.current) return
    show.current = startShow(hero, painting.current, surface.current, sky.current, onFinish)
    return () => {
      show.current?.destroy()
      show.current = undefined
    }
  }, [reduced, onFinish])

  useEffect(() => show.current?.setPlaying(!paused), [paused, reduced])

  return <>
    <div className="b-harbor" aria-hidden="true">
      <div className="b-painting">
        <img ref={painting} src="/bahia/san-juan.webp" alt="" width="1774" height="887" fetchPriority="high" />
        {!reduced && <canvas ref={surface} width="1774" height="250" />}
      </div>
    </div>
    {!reduced && <canvas className="b-night" ref={sky} aria-hidden="true" />}
  </>
}
