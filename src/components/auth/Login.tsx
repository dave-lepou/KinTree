import {
  ArrowUp,
  Building2,
  Camera,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react'
import { useAuthForm } from '../../hooks/useAuthForm'
import WhanauSignupFields from './WhanauSignupFields'
import ProviderSignupFields from './ProviderSignupFields'

export default function Login() {
  const auth = useAuthForm()

  const submitLabel =
    auth.mode === 'signin'
      ? auth.loading
        ? 'Signing in...'
        : 'Sign In'
      : auth.loading
        ? 'Creating account...'
        : auth.signupType === 'provider'
          ? 'Create Provider & Sites'
          : auth.signupType === 'kaimahi'
            ? 'Create Kaimahi Account'
            : 'Create Whānau Account'

  return (
    <div className="w-full max-w-md rounded-3xl border-2 border-emerald-400/40 bg-forest-800/90 p-7 text-center shadow-2xl backdrop-blur-md sm:p-9">
      {/* Glowing Circular Logo */}
      <div className="mx-auto mb-5 flex flex-col items-center">
        <div className="logo-glow-ring relative flex h-36 w-36 items-center justify-center rounded-full border-2 border-moss-400 bg-forest-950 p-1.5 sm:h-40 sm:w-40">
          <img
            src="/kintree-logo.png"
            alt="Kintree"
            className="h-full w-full rounded-full object-cover"
          />
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-moss-300">
          Kintree
        </h1>
        <p className="mt-1.5 max-w-xs text-sm text-emerald-200/75">
          Connected care for tamariki, whānau, and kaimahi.
        </p>
      </div>

      {!auth.expanded ? (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              auth.setExpanded(true)
              auth.setError(null)
              auth.setMessage(null)
            }}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-moss-300/50 bg-moss-500 px-5 py-3 text-sm font-bold tracking-wide text-forest-950 shadow-md transition hover:bg-moss-400"
          >
            <LogIn className="h-4 w-4" />
            Login
          </button>
        </div>
      ) : (
        <div className="mt-4 border-t border-emerald-500/25 pt-5 text-left">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-xl border border-emerald-500/20 bg-forest-950/90 p-1">
              <button
                type="button"
                onClick={() => {
                  auth.setMode('signin')
                  auth.setError(null)
                  auth.setMessage(null)
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                  auth.mode === 'signin'
                    ? 'bg-moss-500 text-forest-950'
                    : 'text-emerald-200/80 hover:text-moss-200'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  auth.setMode('signup')
                  auth.setError(null)
                  auth.setMessage(null)
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                  auth.mode === 'signup'
                    ? 'bg-moss-500 text-forest-950'
                    : 'text-emerald-200/80 hover:text-moss-200'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Sign Up
              </button>
            </div>

            <button
              type="button"
              onClick={() => auth.setExpanded(false)}
              title="Collapse login panel"
              aria-label="Collapse login panel"
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/25 bg-forest-950/70 px-2.5 py-2 text-xs font-semibold text-emerald-300/80 transition hover:border-moss-400/50 hover:text-moss-200"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>

          {auth.error && (
            <div className="mb-3.5 rounded-xl border border-rose-400/40 bg-rose-950/70 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
              {auth.error}
            </div>
          )}

          {auth.message && (
            <div className="mb-3.5 rounded-xl border border-moss-400/40 bg-emerald-950/80 px-3.5 py-2.5 text-xs font-semibold text-moss-200">
              {auth.message}
            </div>
          )}

          <form
            onSubmit={
              auth.mode === 'signin' ? auth.handleSignIn : auth.handleSignUp
            }
            className="space-y-3.5"
          >
            {auth.mode === 'signup' && (
              <>
                {/* 3-Way Account Role Selector */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-emerald-200">
                    I am registering as
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-500/20 bg-forest-950/85 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        auth.setSignupType('whanau')
                        auth.setError(null)
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                        auth.signupType === 'whanau'
                          ? 'bg-emerald-700/80 text-moss-200 shadow-sm'
                          : 'text-emerald-200/70 hover:text-moss-200'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      Whānau
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        auth.setSignupType('kaimahi')
                        auth.setError(null)
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                        auth.signupType === 'kaimahi'
                          ? 'bg-emerald-700/80 text-moss-200 shadow-sm'
                          : 'text-emerald-200/70 hover:text-moss-200'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      Kaimahi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        auth.setSignupType('provider')
                        auth.setError(null)
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                        auth.signupType === 'provider'
                          ? 'bg-emerald-700/80 text-moss-200 shadow-sm'
                          : 'text-emerald-200/70 hover:text-moss-200'
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      Provider
                    </button>
                  </div>
                </div>

                {/* Mandatory Profile Photo Upload */}
                <div className="flex items-center gap-4 rounded-xl border border-emerald-500/25 bg-forest-950/75 p-3.5">
                  {auth.photoPreview ? (
                    <img
                      src={auth.photoPreview}
                      alt="Profile preview"
                      className="h-20 w-20 shrink-0 rounded-full border-2 border-moss-400 object-cover object-top shadow-md"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
                      <Camera className="h-7 w-7" />
                    </div>
                  )}

                  <div className="flex-1">
                    <div className="text-xs font-bold text-moss-200">
                      {auth.signupType === 'provider'
                        ? 'Admin Profile Photo *'
                        : 'Profile Photo *'}
                    </div>
                    <p className="text-[11px] text-emerald-200/70">
                      Required for tamariki safety &amp; identification.
                    </p>
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/40 bg-forest-900 px-3 py-1.5 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800">
                      <Camera className="h-3.5 w-3.5" />
                      {auth.photoPreview ? 'Change Photo' : 'Choose Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={auth.handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                    <User className="h-3.5 w-3.5 text-moss-400" />
                    {auth.signupType === 'provider'
                      ? 'Admin Lead Full Name *'
                      : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={auth.name}
                    onChange={(e) => auth.setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                  />
                </div>

                {auth.signupType === 'whanau' && (
                  <WhanauSignupFields
                    phone={auth.phone}
                    onPhoneChange={auth.setPhone}
                    address={auth.address}
                    onAddressChange={auth.setAddress}
                    altContacts={auth.altContacts}
                    onAltContactsChange={auth.setAltContacts}
                  />
                )}

                {auth.signupType === 'provider' ? (
                  <ProviderSignupFields
                    orgName={auth.orgName}
                    onOrgNameChange={auth.setOrgName}
                    region={auth.region}
                    onRegionChange={auth.setRegion}
                    phone={auth.phone}
                    onPhoneChange={auth.setPhone}
                    venues={auth.venues}
                    onAddVenue={auth.addVenueRow}
                    onUpdateVenue={auth.updateVenueRow}
                    onRemoveVenue={auth.removeVenueRow}
                  />
                ) : (
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                      <KeyRound className="h-3.5 w-3.5 text-moss-400" />
                      {auth.signupType === 'kaimahi'
                        ? 'Kaimahi / Staff Invite Code *'
                        : 'Whānau Invite Code *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={auth.inviteCode}
                      onChange={(e) => auth.setInviteCode(e.target.value)}
                      placeholder={
                        auth.signupType === 'kaimahi'
                          ? 'e.g. KAIMAHI2026'
                          : 'e.g. KINTREE2026'
                      }
                      className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm font-semibold text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Mail className="h-3.5 w-3.5 text-moss-400" />
                Email
              </label>
              <input
                type="email"
                required
                value={auth.email}
                onChange={(e) => auth.setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Lock className="h-3.5 w-3.5 text-moss-400" />
                Password
              </label>
              <input
                type="password"
                required
                value={auth.password}
                onChange={(e) => auth.setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={auth.loading}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-moss-500 px-4 py-2.5 text-sm font-bold text-forest-950 shadow-md transition hover:bg-moss-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {auth.mode === 'signin' ? (
                <LogIn className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {submitLabel}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
