import { Building2, Globe, MapPin, Phone, Plus, Trash2 } from 'lucide-react'
import type { InitialVenueDraft } from '../../hooks/useAuthForm'

interface ProviderSignupFieldsProps {
  orgName: string
  onOrgNameChange: (val: string) => void
  region: string
  onRegionChange: (val: string) => void
  phone: string
  onPhoneChange: (val: string) => void
  venues: InitialVenueDraft[]
  onAddVenue: () => void
  onUpdateVenue: (
    index: number,
    field: keyof InitialVenueDraft,
    value: string,
  ) => void
  onRemoveVenue: (index: number) => void
}

export default function ProviderSignupFields({
  orgName,
  onOrgNameChange,
  region,
  onRegionChange,
  phone,
  onPhoneChange,
  venues,
  onAddVenue,
  onUpdateVenue,
  onRemoveVenue,
}: ProviderSignupFieldsProps) {
  return (
    <div className="space-y-3.5 rounded-2xl border border-emerald-500/25 bg-forest-950/60 p-3.5">
      <div className="text-xs font-bold tracking-wide text-moss-300 uppercase">
        Organisation &amp; Sites Setup
      </div>

      <div>
        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <Building2 className="h-3.5 w-3.5 text-moss-400" />
          Organisation / Provider Name *
        </label>
        <input
          type="text"
          required
          value={orgName}
          onChange={(e) => onOrgNameChange(e.target.value)}
          placeholder="e.g. Tamariki Tū After School Care"
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/90 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
            <Phone className="h-3.5 w-3.5 text-moss-400" />
            Provider Phone *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            placeholder="e.g. 04 567 8910"
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/90 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
            <Globe className="h-3.5 w-3.5 text-moss-400" />
            Region / Rohe
          </label>
          <input
            type="text"
            value={region}
            onChange={(e) => onRegionChange(e.target.value)}
            placeholder="e.g. Wellington / Porirua"
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/90 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
            <MapPin className="h-3.5 w-3.5 text-moss-400" />
            Sites / Venues ({venues.length}) *
          </span>
          <button
            type="button"
            onClick={onAddVenue}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-moss-400/40 bg-forest-900 px-2.5 py-1 text-[11px] font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800"
          >
            <Plus className="h-3 w-3" />
            Add Another Site
          </button>
        </div>

        {venues.map((venue, index) => (
          <div
            key={index}
            className="space-y-2 rounded-xl border border-emerald-500/20 bg-forest-900/70 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-300/80">
                Site #{index + 1}
              </span>
              {venues.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveVenue(index)}
                  aria-label={`Remove site ${index + 1}`}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={venue.name}
              onChange={(e) => onUpdateVenue(index, 'name', e.target.value)}
              placeholder="Site name (e.g. Kauri Hall)"
              className="w-full rounded-lg border border-emerald-500/25 bg-forest-950/90 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
            <input
              type="text"
              value={venue.address}
              onChange={(e) => onUpdateVenue(index, 'address', e.target.value)}
              placeholder="Street address (optional)"
              className="w-full rounded-lg border border-emerald-500/25 bg-forest-950/90 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>
        ))}
      </div>

      <p className="text-[11px] leading-relaxed text-emerald-200/70">
        Unique Whānau &amp; Kaimahi invite codes will be generated automatically
        for your organisation once created.
      </p>
    </div>
  )
}
