import Icon from '../components/ui/Icon'

export function Stars({ n, big = false }: { n: number; big?: boolean }) {
  return (
    <span className={`stars ${big ? 'big' : ''}`} aria-label={`${n}/3`}>
      {[0, 1, 2].map((i) => (
        <Icon key={i} name="star" size={big ? 22 : 13} fill={i < n} className={i < n ? 'on' : 'off'} />
      ))}
    </span>
  )
}
