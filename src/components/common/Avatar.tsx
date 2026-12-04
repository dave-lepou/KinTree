interface AvatarProps {
  src?: string | null
  alt: string
  fallbackText?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  borderClassName?: string
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-12 w-12 text-sm', // Navbar & compact lists (up from h-9/h-10)
  md: 'h-16 w-16 text-base', // Roster rows, pickups, & cards (up from h-12/h-14)
  lg: 'h-20 w-20 text-lg', // Signup preview & directory cards (up from h-14/h-16)
  xl: 'h-28 w-28 text-2xl', // Profile page & hero cards (up from h-20/h-24)
}

export default function Avatar({
  src,
  alt,
  fallbackText,
  size = 'md',
  borderClassName = 'border-2 border-moss-400/70',
}: AvatarProps) {
  const initials = (fallbackText || alt || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full ${borderClassName} object-cover object-top shadow-sm`}
      />
    )
  }

  return (
    <div
      aria-label={alt}
      className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full ${borderClassName} bg-forest-900 font-bold text-moss-300 shadow-sm`}
    >
      {initials || '?'}
    </div>
  )
}
