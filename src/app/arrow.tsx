export default function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ display:"inline-block", width:"1.12em", height:"1.12em", verticalAlign:"-.17em", flexShrink:0 }}>
    <path d="M3 12h18m-8-8 8 8-8 8" transform={diagonal ? "rotate(-45 12 12)" : undefined}/>
  </svg>;
}
