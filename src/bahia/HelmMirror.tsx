import './helm-mirror.css'

/** A drawn desktop; the Mac and the phone show the same one, so a spot on one maps to the other. */
function HelmDesk() {
  return <>
    <div className="b-helm-menubar"><i /><i /><i /><i /></div>
    <div className="b-helm-win is-back"><span /><i /><i /><i /></div>
    <div className="b-helm-win is-front"><span /><i /><i /><i /><i /></div>
  </>
}

/** Helm's panel: the Mac streams to the iPhone, a tap there moves the cursor here, then "Hey Helm". */
export function HelmMirror({ say, label }: { say: string; label: string }) {
  return <div className="b-helm" role="img" aria-label={label}>
    <div className="b-helm-mac" aria-hidden="true">
      <div className="b-helm-screen"><HelmDesk /><span className="b-helm-cursor" /></div>
      <span className="b-helm-stand" />
    </div>
    <div className="b-helm-phone" aria-hidden="true">
      <div className="b-helm-screen"><HelmDesk /><span className="b-helm-tap" /></div>
    </div>
    <p className="b-helm-say" aria-hidden="true"><span className="b-wave"><i /><i /><i /><i /><i /></span>{say}</p>
  </div>
}
