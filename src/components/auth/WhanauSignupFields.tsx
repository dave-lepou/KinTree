import { MapPin, Phone, Users } from 'lucide-react'

interface WhanauSignupFieldsProps {
  phone: string
  onPhoneChange: (val: string) => void
  address: string
  onAddressChange: (val: string) => void
  altContacts: string
  onAltContactsChange: (val: string) => void
}

export default function WhanauSignupFields({
  phone,
  onPhoneChange,
  address,
  onAddressChange,
  altContacts,
  onAltContactsChange,
}: WhanauSignupFieldsProps) {
  return (
    <>
      <div>
        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <Phone className="h-3.5 w-3.5 text-moss-400" />
          Phone Number *
        </label>
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="e.g. 021 123 4567"
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <MapPin className="h-3.5 w-3.5 text-moss-400" />
          Home Address *
        </label>
        <input
          type="text"
          required
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="e.g. 14 Kauri Street, Lower Hutt"
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <Users className="h-3.5 w-3.5 text-moss-400" />
          Alternative Contact Numbers
        </label>
        <input
          type="text"
          value={altContacts}
          onChange={(e) => onAltContactsChange(e.target.value)}
          placeholder="e.g. Aunty Aroha: 022 444 1122 (optional)"
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>
    </>
  )
}
