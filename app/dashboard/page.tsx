'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useAuth } from '@/components/layout/AuthProvider'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { KoryBalance } from '@/components/ui/KoryBalance'
import { StarRating } from '@/components/ui/StarRating'
import { CASES, AVAILABILITY_DAYS, VILLES } from '@/lib/constants'
import { slugify } from '@/lib/utils'
import type { ReservationStatus } from '@/lib/supabase/types'
import {
  Copy,
  Check,
  Phone,
  MessageCircle,
  Star,
  Camera,
  X,
  TrendingUp,
  Loader2,
  Share2,
  UserCheck,
  ExternalLink,
  Calendar,
  User,
} from 'lucide-react'
import { usePhotoUpload } from '@/lib/usePhotoUpload'
import { createClient } from '@/lib/supabase/client'

// ─── Status helpers ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ReservationStatus }) {
  const config: Record<ReservationStatus, { label: string; classes: string }> = {
    pending: {
      label: 'En attente',
      classes: 'bg-amber-50 text-amber-700 border border-amber-200',
    },
    accepted: {
      label: 'Acceptée',
      classes: 'bg-green-50 text-green-700 border border-green-200',
    },
    refused: {
      label: 'Refusée',
      classes: 'bg-red-50 text-red-700 border border-red-200',
    },
    completed: {
      label: 'Terminée',
      classes: 'bg-gray-100 text-gray-600 border border-gray-200',
    },
    disputed: {
      label: 'En litige',
      classes: 'bg-orange-50 text-orange-700 border border-orange-200',
    },
  }
  const c = config[status]
  return (
    <span
      className={`inline-flex items-center rounded-full text-xs font-medium px-2.5 py-0.5 ${c.classes}`}
    >
      {c.label}
    </span>
  )
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ─── Reservation Card ─────────────────────────────────────────────────────────

function ReservationCard({
  reservationId,
  name,
  avatar,
  service,
  date,
  time,
  status,
  whatsapp,
  phone,
  contactRevealedInitial,
  hasReview,
  onLeaveReview,
  onRefresh,
}: {
  reservationId: string
  name: string
  avatar: string | null
  service: string
  date: string
  time: string
  status: ReservationStatus
  whatsapp: string
  phone: string
  contactRevealedInitial: boolean
  hasReview: boolean
  onLeaveReview: () => void
  onRefresh?: () => void
}) {
  const [contactRevealed, setContactRevealed] = useState(contactRevealedInitial)
  const [revealing, setRevealing] = useState(false)

  async function handleReveal() {
    setRevealing(true)
    try {
      await fetch('/api/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reservationId, action: 'reveal_contact' }),
      })
      setContactRevealed(true)
      onRefresh?.()
    } finally {
      setRevealing(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-brown/10 p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar src={avatar} name={name} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-brown text-sm">{name}</p>
              <p className="text-xs text-brown/60 mt-0.5 line-clamp-1">{service}</p>
            </div>
            <StatusBadge status={status} />
          </div>
          <p className="text-xs text-brown/50 mt-1.5">
            {formatDate(date)} à {time}
          </p>
        </div>
      </div>

      {status === 'accepted' && (
        <div className="mt-3 pt-3 border-t border-brown/8">
          {contactRevealed ? (
            <div className="flex flex-col gap-2">
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour, je vous contacte suite à notre réservation "${service}" sur Talents d'Afrique 👋`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-lg hover:bg-green-100 active:scale-95 transition-all w-fit"
                >
                  <MessageCircle className="w-4 h-4" />
                  Ouvrir WhatsApp
                  <span className="text-green-600/70 font-normal">{whatsapp}</span>
                </a>
              )}
              {phone && phone !== whatsapp && (
                <a
                  href={`tel:${phone.replace(/\s/g, '')}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 active:scale-95 transition-all w-fit"
                >
                  <Phone className="w-4 h-4" />
                  {phone}
                </a>
              )}
              {!whatsapp && !phone && (
                <p className="text-xs text-brown/50 italic">Aucun contact renseigné.</p>
              )}
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReveal}
              disabled={revealing}
            >
              {revealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Phone className="w-3.5 h-3.5" />}
              Contacter (1 Kory)
            </Button>
          )}
        </div>
      )}

      {status === 'completed' && !hasReview && (
        <div className="mt-3 pt-3 border-t border-brown/8">
          <Button variant="ghost" size="sm" onClick={onLeaveReview}>
            <Star className="w-3.5 h-3.5" />
            Laisser un avis
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Review Modal ─────────────────────────────────────────────────────────────

function ReviewModal({
  name,
  reservationId,
  talentId,
  reviewerId,
  onClose,
}: {
  name: string
  reservationId: string
  talentId: string
  reviewerId: string
  onClose: () => void
}) {
  const supabase = createClient()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  async function handleSubmit() {
    if (rating === 0) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      // Use server API — validates permissions, updates trust_score, notifies talent
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservation_id: reservationId, talent_id: talentId, rating, comment }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Erreur lors de la publication')
      }
      setSubmitted(true)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Erreur lors de la publication')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-xl">
          <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <Check className="w-6 h-6 text-green-600" />
          </div>
          <p className="font-semibold text-brown">Avis publié !</p>
          <p className="text-sm text-brown/60 mt-1">Merci pour votre retour.</p>
          <Button variant="primary" size="sm" className="mt-4" onClick={onClose}>
            Fermer
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-brown">Avis pour {name}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-brown/5 transition-colors"
          >
            <X className="w-4 h-4 text-brown/50" />
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-brown mb-2">Votre note</p>
            <StarRating
              rating={rating}
              interactive
              onChange={setRating}
              size="md"
            />
          </div>
          <Textarea
            label="Votre commentaire"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Partagez votre expérience..."
            rows={4}
          />
          {submitError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {submitError}
            </p>
          )}
          <Button
            variant="primary"
            fullWidth
            disabled={rating === 0 || submitting}
            isLoading={submitting}
            onClick={handleSubmit}
          >
            Publier l&apos;avis
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Reservations Tab ─────────────────────────────────────────────────────────

type ReservationRow = {
  id: string
  client_id?: string
  service: string
  requested_date: string
  requested_time: string
  status: ReservationStatus
  contact_revealed: boolean
  talent_id?: string
  talent?: { name: string; avatar_url: string | null; whatsapp: string | null; phone: string | null }
  client?: { name: string; avatar_url: string | null; phone: string | null; whatsapp: string | null }
}

type ReviewTarget = { reservationId: string; talentId: string; name: string }

function ReservationsTab({ userId, isTalent }: { userId: string; isTalent: boolean }) {
  const supabase = createClient()
  const [subTab, setSubTab] = useState<'client' | 'talent'>(isTalent ? 'talent' : 'client')
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null)
  const [clientReservations, setClientReservations] = useState<ReservationRow[]>([])
  const [talentReservations, setTalentReservations] = useState<ReservationRow[]>([])
  const [loadingRes, setLoadingRes] = useState(true)
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [actionError, setActionError] = useState<string | null>(null)
  // Track which reservations already have a review from this user
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set())

  async function loadReservations() {
    const [clientRes, talentRes, reviewsRes, contactsRes] = await Promise.all([
      supabase
        .from('reservations')
        .select('id, service, requested_date, requested_time, status, contact_revealed, talent_id, talent:profiles!talent_id(name, avatar_url)')
        .eq('client_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('reservations')
        .select('id, service, requested_date, requested_time, status, contact_revealed, talent_id, client_id, client:profiles!client_id(name, avatar_url)')
        .eq('talent_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('reservation_id')
        .eq('reviewer_id', userId),
      supabase.rpc('my_contacts'),
    ])
    const contacts = new Map(
      ((contactsRes.data ?? []) as { id: string; phone: string | null; whatsapp: string | null }[])
        .map((c) => [c.id, c])
    )
    setClientReservations(((clientRes.data ?? []) as unknown as ReservationRow[]).map((r) => ({
      ...r,
      talent: r.talent && { ...r.talent, phone: contacts.get(r.talent_id ?? '')?.phone ?? null, whatsapp: contacts.get(r.talent_id ?? '')?.whatsapp ?? null },
    })))
    setTalentReservations(((talentRes.data ?? []) as unknown as ReservationRow[]).map((r) => ({
      ...r,
      client: r.client && { ...r.client, phone: contacts.get(r.client_id ?? '')?.phone ?? null, whatsapp: contacts.get(r.client_id ?? '')?.whatsapp ?? null },
    })))
    setReviewedIds(new Set((reviewsRes.data ?? []).map((r: { reservation_id: string }) => r.reservation_id)))
    setLoadingRes(false)
  }

  useEffect(() => {
    loadReservations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  async function handleAction(reservationId: string, action: 'accept' | 'refuse' | 'complete') {
    setActionLoading((prev) => ({ ...prev, [reservationId]: true }))
    setActionError(null)
    try {
      const res = await fetch('/api/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reservationId, action }),
      })
      if (!res.ok) {
        const err = await res.json()
        setActionError(err.error ?? 'Une erreur est survenue')
      }
      await loadReservations()
    } finally {
      setActionLoading((prev) => ({ ...prev, [reservationId]: false }))
    }
  }

  if (loadingRes) return (
    <div className="flex justify-center py-12">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div>
      {actionError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="shrink-0 text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className="flex gap-1 mb-6 bg-brown/5 p-1 rounded-xl w-fit">
        <button
          onClick={() => setSubTab('client')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            subTab === 'client'
              ? 'bg-white text-brown shadow-sm'
              : 'text-brown/60 hover:text-brown'
          }`}
        >
          En tant que client
        </button>
        <button
          onClick={() => setSubTab('talent')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            subTab === 'talent'
              ? 'bg-white text-brown shadow-sm'
              : 'text-brown/60 hover:text-brown'
          }`}
        >
          En tant que talent
        </button>
      </div>

      {subTab === 'client' && (
        <div className="flex flex-col gap-3">
          {clientReservations.length === 0 ? (
            <p className="text-brown/50 text-sm py-6 text-center">Aucune réservation pour l&apos;instant.</p>
          ) : clientReservations.map((r) => (
            <ReservationCard
              key={r.id}
              reservationId={r.id}
              name={r.talent?.name ?? '—'}
              avatar={r.talent?.avatar_url ?? null}
              service={r.service}
              date={r.requested_date}
              time={r.requested_time}
              status={r.status}
              whatsapp={r.talent?.whatsapp ?? ''}
              phone={r.talent?.phone ?? ''}
              contactRevealedInitial={r.contact_revealed}
              hasReview={reviewedIds.has(r.id)}
              onRefresh={loadReservations}
              onLeaveReview={() => r.talent_id && setReviewTarget({
                reservationId: r.id,
                talentId: r.talent_id,
                name: r.talent?.name ?? '—',
              })}
            />
          ))}
        </div>
      )}

      {subTab === 'talent' && (
        <div className="flex flex-col gap-3">
          {talentReservations.length === 0 ? (
            <p className="text-brown/50 text-sm py-6 text-center">Aucune demande reçue pour l&apos;instant.</p>
          ) : talentReservations.map((r) => (
            <div key={r.id} className="flex flex-col gap-2">
              <ReservationCard
                reservationId={r.id}
                name={r.client?.name ?? '—'}
                avatar={r.client?.avatar_url ?? null}
                service={r.service}
                date={r.requested_date}
                time={r.requested_time}
                status={r.status}
                whatsapp={r.client?.whatsapp ?? r.client?.phone ?? ''}
                phone={r.client?.phone ?? ''}
                contactRevealedInitial={r.status === 'accepted'}
                hasReview={false}
                onLeaveReview={() => {}}
              />
              {r.status === 'pending' && (
                <div className="flex gap-2 px-4 pb-3 -mt-1">
                  <button
                    disabled={actionLoading[r.id]}
                    onClick={() => handleAction(r.id, 'accept')}
                    className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                  >
                    {actionLoading[r.id] ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    Accepter (−1 Kory)
                  </button>
                  <button
                    disabled={actionLoading[r.id]}
                    onClick={() => handleAction(r.id, 'refuse')}
                    className="flex items-center gap-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Refuser
                  </button>
                </div>
              )}
              {r.status === 'accepted' && (
                <div className="flex gap-2 px-4 pb-3 -mt-1">
                  <button
                    disabled={actionLoading[r.id]}
                    onClick={() => handleAction(r.id, 'complete')}
                    className="flex items-center gap-1.5 text-xs font-medium text-brown/70 bg-brown/5 border border-brown/15 px-3 py-1.5 rounded-lg hover:bg-brown/10 transition-colors disabled:opacity-50"
                  >
                    {actionLoading[r.id] ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    Marquer comme terminée
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {reviewTarget && (
        <ReviewModal
          name={reviewTarget.name}
          reservationId={reviewTarget.reservationId}
          talentId={reviewTarget.talentId}
          reviewerId={userId}
          onClose={() => { setReviewTarget(null); loadReservations() }}
        />
      )}
    </div>
  )
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab({ profile }: { profile: NonNullable<ReturnType<typeof useAuth>['profile']> }) {
  const supabase = createClient()
  const { refreshProfile } = useAuth()
  const [name, setName] = useState(profile.name)
  const [city, setCity] = useState(profile.city)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [photos, setPhotos] = useState<string[]>(profile.photos ?? [])
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  // Talent section state
  const [isTalent, setIsTalent] = useState(profile.is_talent ?? false)
  const [caseSlug, setCaseSlug] = useState(profile.case_slug ?? '')
  const [subServices, setSubServices] = useState<string[]>(profile.sub_services ?? [])
  const [availability, setAvailability] = useState<Record<string, { start: string; end: string }>>(
    (profile.availability as Record<string, { start: string; end: string }>) ?? {}
  )

  const { upload, remove, uploading, error: uploadError, canAdd, maxPhotos, maxSizeMb } =
    usePhotoUpload(photos, setPhotos)

  function copyCode() {
    navigator.clipboard.writeText(profile.parrain_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function shareCode() {
    const siteUrl = typeof window !== 'undefined'
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://talentsdafrique.com')
    const url = `${siteUrl}/inscription?ref=${profile.parrain_code}`
    const text = `Rejoins Talents d'Afrique, la communauté des talents de la diaspora africaine 🌍✨\n\nUtilise mon code de parrainage pour t'inscrire et reçois des Korys en cadeau !\n\n🎁 Code : ${profile.parrain_code}\n👉 ${url}`

    // Essaie Web Share API, sinon copie dans le presse-papiers
    try {
      if (navigator.share && typeof navigator.share === 'function') {
        await navigator.share({ title: "Talents d'Afrique", text, url })
        return
      }
    } catch {
      // annulé par l'utilisateur ou non supporté
    }
    // Fallback : copie le lien
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // Fallback ultime : prompt
      window.prompt('Copie ce lien de parrainage :', url)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleAvatarUpload(file: File) {
    setAvatarUploading(true)
    setAvatarError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('type', 'avatar')
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        setAvatarError(errData.error ?? 'Échec du téléchargement. Veuillez réessayer.')
        return
      }
      const data = await res.json()
      if (data.avatar_url) {
        setAvatarUrl(data.avatar_url)
        await refreshProfile()
      }
    } catch {
      setAvatarError('Erreur réseau. Vérifiez votre connexion et réessayez.')
    } finally {
      setAvatarUploading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    const update: Record<string, unknown> = {
      name,
      city,
      phone: phone || null,
      bio: bio || null,
    }
    // Sauvegarder aussi les infos talent
    update.is_talent = isTalent
    update.case_slug = caseSlug || null
    update.sub_services = subServices
    update.availability = availability
    const { error } = await supabase.from('profiles').update(update).eq('id', profile.id)
    setSaving(false)
    if (error) {
      setSaveError(error.message)
    } else {
      await refreshProfile()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Avatar & basic info */}
      <div className="bg-white rounded-xl border border-brown/10 p-5 shadow-sm">
        <h3 className="font-semibold text-brown mb-4">Informations personnelles</h3>
        <div className="flex items-center gap-4 mb-5">
          <div className="flex flex-col items-center gap-1">
            <div className="relative">
              <Avatar src={avatarUrl} name={profile.name} size="xl" />
              <label className={`absolute -bottom-1 -right-1 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm cursor-pointer ${avatarUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                {avatarUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAvatarUpload(f); e.target.value = '' }}
                />
              </label>
            </div>
            {avatarError && <p className="text-xs text-red-600 mt-1 max-w-[100px] text-center">{avatarError}</p>}
          </div>
          <div>
            <p className="font-medium text-brown">{profile.name}</p>
            <p className="text-sm text-brown/50">{profile.city}</p>
            <Badge
              variant={profile.status === 'parraine' ? 'parraine' : 'observation'}
              size="sm"
              className="mt-1"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nom complet"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Ville"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            options={VILLES.map((v) => ({ value: v, label: v }))}
          />
          <Input
            label="Téléphone / WhatsApp"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+33 6 12 34 56 78"
          />
        </div>
        <div className="mt-4">
          <Textarea
            label="Bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Présentez-vous en quelques mots..."
            rows={3}
          />
        </div>
      </div>

      {/* Photos */}
      <div className="bg-white rounded-xl border border-brown/10 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-brown">Mes photos</h3>
          <span className="text-xs text-brown/40">{photos.length}/{maxPhotos} · max {maxSizeMb} Mo</span>
        </div>
        {uploadError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3 border border-red-100">
            {uploadError}
          </p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          {photos.map((photo, i) => (
            <div
              key={photo}
              className="relative aspect-square rounded-lg overflow-hidden bg-brown/5 group"
            >
              <Image
                src={photo}
                alt={`Photo ${i + 1}`}
                fill
                className="object-cover"
              />
              <button
                onClick={() => remove(photo)}
                disabled={uploading}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center disabled:cursor-not-allowed"
                title="Supprimer"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
          ))}
          {photos.length < maxPhotos &&
            Array.from({ length: maxPhotos - photos.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="aspect-square rounded-lg bg-brown/5 border-2 border-dashed border-brown/15 flex items-center justify-center"
              >
                <Camera className="w-6 h-6 text-brown/25" />
              </div>
            ))}
        </div>

        {canAdd && (
          <label className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-brown/20 text-sm font-medium text-brown hover:bg-brown/5 transition-colors cursor-pointer ${uploading ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}>
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Upload en cours…
              </>
            ) : (
              <>
                <Camera className="w-3.5 h-3.5" />
                Ajouter une photo
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) upload(file)
                e.target.value = '' // reset pour permettre re-select
              }}
            />
          </label>
        )}
      </div>

      {/* Talent section — always visible */}
      <div className="bg-white rounded-xl border border-brown/10 p-5 shadow-sm">
        <h3 className="font-semibold text-brown mb-1">Mon profil talent</h3>
        <p className="text-sm text-brown/60 mb-4">
          Activez cette option pour apparaître dans les résultats de recherche.
        </p>

        {/* Toggle is_talent */}
        <label className="flex items-center gap-3 cursor-pointer mb-5">
          <div
            onClick={() => setIsTalent((v) => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors ${isTalent ? 'bg-green-500' : 'bg-brown/20'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${isTalent ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </div>
          <span className="text-sm font-medium text-brown flex items-center gap-1.5">
            <UserCheck className="w-4 h-4" />
            Proposer mes services sur Talents d&apos;Afrique
          </span>
        </label>

        {isTalent && (
          <>
            {/* Case selector */}
            <div className="mb-4">
              <Select
                label="Ma Case"
                value={caseSlug}
                onChange={(e) => { setCaseSlug(e.target.value); setSubServices([]) }}
                options={CASES.map((c) => ({ value: c.slug, label: `${c.icon} ${c.label}` }))}
                placeholder="Choisir ma catégorie"
              />
            </div>

            {/* Sub-services */}
            {caseSlug && (
              <div className="mb-4">
                <p className="text-sm font-medium text-brown mb-2">Mes services</p>
                <div className="flex flex-wrap gap-2">
                  {(CASES.find((c) => c.slug === caseSlug)?.services ?? []).map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() =>
                        setSubServices((prev) =>
                          prev.includes(svc) ? prev.filter((s) => s !== svc) : [...prev, svc]
                        )
                      }
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        subServices.includes(svc)
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-brown/60 border-brown/20 hover:border-primary/50'
                      }`}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Availability */}
            <div className="mb-5">
              <p className="text-sm font-medium text-brown mb-2">Disponibilités</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {AVAILABILITY_DAYS.map((day) => {
                  const isAvail = day in availability
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setAvailability((prev) => {
                          const next = { ...prev }
                          if (isAvail) { delete next[day] }
                          else { next[day] = { start: '09:00', end: '18:00' } }
                          return next
                        })
                      }
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        isAvail
                          ? 'bg-secondary text-white border-secondary'
                          : 'bg-white text-brown/60 border-brown/20 hover:border-secondary/50'
                      }`}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-4 border-t border-brown/8">
              {caseSlug && (
                <a
                  href={`/cases/${caseSlug}/${slugify(profile.name)}-${profile.id.slice(0, 6)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brown/20 text-sm font-medium text-brown hover:bg-brown/5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Voir mon profil public
                </a>
              )}
              <button
                type="button"
                onClick={async () => {
                  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://talentsdafrique.com'
                  const talentSlug = `${slugify(profile.name)}-${profile.id.slice(0, 6)}`
                  const profileUrl = caseSlug
                    ? `${siteUrl}/cases/${caseSlug}/${talentSlug}`
                    : `${siteUrl}`
                  const shareData = {
                    title: `${profile.name} — Talents d'Afrique`,
                    text: `Découvrez mon profil sur Talents d'Afrique ! Je propose mes services dans la communauté africaine.`,
                    url: profileUrl,
                  }
                  if (navigator.share) {
                    try { await navigator.share(shareData) } catch { /* user cancelled */ }
                  } else {
                    navigator.clipboard.writeText(profileUrl)
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Partager mon profil
              </button>
            </div>
          </>
        )}
      </div>

      {/* Referral code */}
      <div className="bg-white rounded-xl border border-brown/10 p-5 shadow-sm">
        <h3 className="font-semibold text-brown mb-1">Code parrain</h3>
        <p className="text-sm text-brown/60 mb-3">
          Partagez ce code pour parrainer de nouveaux membres et gagner des Korys.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 bg-brown/5 rounded-lg px-4 py-2.5 font-mono font-bold text-brown tracking-widest text-lg text-center sm:text-left">
            {profile.parrain_code}
          </div>
          <div className="flex gap-2 sm:gap-3">
            <button
              onClick={copyCode}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-brown/15 hover:bg-brown/5 transition-colors text-sm font-medium text-brown"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-600" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copier
                </>
              )}
            </button>
            <button
              onClick={shareCode}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white hover:bg-primary/90 active:scale-95 transition-all text-sm font-medium"
            >
              {copied ? (
                <><Check className="w-4 h-4" />Lien copié !</>
              ) : (
                <><Share2 className="w-4 h-4" />Inviter</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Save */}
      {saveError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {saveError}
        </p>
      )}
      <Button
        variant="primary"
        size="lg"
        className="w-fit"
        onClick={handleSave}
        isLoading={saving}
      >
        {saved ? (
          <>
            <Check className="w-4 h-4" />
            Sauvegardé
          </>
        ) : (
          'Sauvegarder'
        )}
      </Button>
    </div>
  )
}

// ─── Korys Tab ────────────────────────────────────────────────────────────────

function KorysTab({ balance, userId }: { balance: number; userId: string }) {
  const supabase = createClient()
  const [transactions, setTransactions] = useState<{ id: string; created_at: string; reason: string; amount: number }[]>([])
  const [loadingTx, setLoadingTx] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('kory_transactions')
        .select('id, created_at, reason, amount')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      setTransactions(data ?? [])
      setLoadingTx(false)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])
  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Balance */}
      <div className="bg-white rounded-xl border border-brown/10 p-6 shadow-sm">
        <KoryBalance balance={balance} variant="full" className="mb-4" />
        <p className="text-sm text-brown/60">
          Le Kory est la monnaie virtuelle de la communauté Talents d&apos;Afrique.
          Il s&apos;inspire du Cauri, ancien symbole d&apos;échange de notre communauté.
        </p>
      </div>

      {/* How to earn */}
      <div className="bg-white rounded-xl border border-brown/10 p-5 shadow-sm">
        <h3 className="font-semibold text-brown mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          Comment gagner des Korys
        </h3>
        <ul className="flex flex-col gap-3">
          {[
            { label: 'Inscription sur la plateforme', amount: '+10 Korys' },
            { label: 'Parrainer un nouveau membre', amount: '+3 Korys' },
            { label: "Être parrainé par un membre de confiance", amount: '+3 Korys' },
            {
              label: 'Répondre aux 5 premières demandes (offert)',
              amount: 'Gratuit',
            },
          ].map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-brown/70">{item.label}</span>
              <span className="font-semibold text-secondary">{item.amount}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 pt-3 border-t border-brown/8 text-xs text-brown/50">
          Chaque acceptation de demande coûte 1 Kory au talent (sauf les 5 premières).
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-white rounded-xl border border-brown/10 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-brown/8">
          <h3 className="font-semibold text-brown">Historique des transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-brown/3">
                <th className="text-left px-5 py-3 text-xs font-medium text-brown/50 uppercase tracking-wide">
                  Date
                </th>
                <th className="text-left px-5 py-3 text-xs font-medium text-brown/50 uppercase tracking-wide">
                  Motif
                </th>
                <th className="text-right px-5 py-3 text-xs font-medium text-brown/50 uppercase tracking-wide">
                  Montant
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brown/6">
              {loadingTx ? (
                <tr><td colSpan={3} className="px-5 py-6 text-center text-brown/40 text-sm">Chargement…</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-6 text-center text-brown/40 text-sm">Aucune transaction.</td></tr>
              ) : transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-brown/2 transition-colors">
                  <td className="px-5 py-3 text-brown/50 whitespace-nowrap">
                    {new Date(tx.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </td>
                  <td className="px-5 py-3 text-brown">{tx.reason}</td>
                  <td
                    className={`px-5 py-3 text-right font-semibold whitespace-nowrap ${
                      tx.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {tx.amount > 0 ? '+' : ''}
                    {tx.amount} K
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = 'reservations' | 'profil' | 'korys'

export default function DashboardPage() {
  const router = useRouter()
  const { user, profile, loading, refreshProfile } = useAuth()
  // Initialiser l'onglet actif depuis ?tab= dès le premier render (pas d'effect)
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (typeof window !== 'undefined') {
      const tab = new URLSearchParams(window.location.search).get('tab') as Tab | null
      if (tab && (['reservations', 'profil', 'korys'] as string[]).includes(tab)) return tab
    }
    return 'reservations'
  })
  const [profileTimedOut, setProfileTimedOut] = useState(false)
  // Guide talent : affiché quand ?guide=talent dans l'URL
  const [showTalentGuide, setShowTalentGuide] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('guide') === 'talent'
      : false
  )

  // Redirect non-authentifié en useEffect (pas dans le render)
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/connexion')
    }
  }, [loading, user, router])

  // Timeout si profil jamais chargé (ex: trigger Supabase manqué)
  useEffect(() => {
    if (loading || !user || profile) return
    const t = setTimeout(() => setProfileTimedOut(true), 6000)
    return () => clearTimeout(t)
  }, [loading, user, profile])

  if (loading || (!user && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full" />
      </div>
    )
  }

  if (!user) return null

  // Profil en chargement
  if (!profile) {
    if (profileTimedOut) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-cream">
          <div className="text-center max-w-sm px-4">
            <p className="text-brown/70 mb-4">Impossible de charger ton profil.</p>
            <button
              onClick={() => { setProfileTimedOut(false); refreshProfile() }}
              className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
            >
              Réessayer
            </button>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full" />
      </div>
    )
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'reservations', label: 'Réservations', icon: <Calendar className="w-4 h-4" /> },
    { key: 'profil', label: 'Mon profil', icon: <User className="w-4 h-4" /> },
    { key: 'korys', label: 'Mes Korys', icon: <TrendingUp className="w-4 h-4" /> },
  ]

  return (
    <div className="min-h-screen bg-cream">
      {/* Header */}
      <div className="bg-white border-b border-brown/10">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Avatar src={profile.avatar_url} name={profile.name} size="lg" ring="primary" />
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-brown font-playfair">
                Bonjour, {profile.name.split(' ')[0]}
              </h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <Badge
                  variant={profile.status === 'parraine' ? 'parraine' : 'observation'}
                  size="sm"
                />
                <KoryBalance balance={profile.kory_balance} variant="compact" />
                {profile.is_talent && profile.case_slug && (
                  <a
                    href={`/cases/${profile.case_slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary border border-primary/30 rounded-full px-2.5 py-0.5 hover:bg-primary/5 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Voir ma Case
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-0 border-b border-transparent -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-primary text-primary'
                    : 'border-transparent text-brown/50 hover:text-brown'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* Guide : partager ses services (affiché si ?guide=talent) */}
        {showTalentGuide && !profile.is_talent && (
          <div className="bg-brown text-white rounded-xl p-5 mb-6 relative">
            <button
              onClick={() => setShowTalentGuide(false)}
              className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-start gap-4">
              <span className="text-3xl shrink-0">🌟</span>
              <div>
                <h2 className="font-bold font-playfair text-lg mb-1">
                  Propose tes services à la communauté
                </h2>
                <p className="text-white/70 text-sm leading-relaxed mb-4">
                  En 3 étapes simples, ton profil talent sera visible par des milliers de membres de la diaspora africaine.
                </p>
                <ol className="text-sm text-white/80 space-y-1.5 mb-4 list-none">
                  <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-xs font-bold shrink-0">1</span> Clique sur <strong className="text-white">«&nbsp;Mon profil&nbsp;»</strong> ci-dessus</li>
                  <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-xs font-bold shrink-0">2</span> Active le toggle <strong className="text-white">«&nbsp;Proposer mes services&nbsp;»</strong></li>
                  <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-xs font-bold shrink-0">3</span> Choisis ta Case, tes services et tes disponibilités</li>
                </ol>
                <button
                  onClick={() => { setShowTalentGuide(false); setActiveTab('profil') }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Commencer maintenant →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CTA for incomplete talent profiles */}
        {activeTab === 'reservations' && profile.is_talent && !profile.bio && (
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brown">
                ✍️ Complétez votre profil de talent
              </p>
              <p className="text-xs text-brown/60 mt-0.5">
                Ajoutez vos services, disponibilités et photos pour être visible par les clients.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('profil')}
              className="shrink-0 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              Modifier →
            </button>
          </div>
        )}
        {activeTab === 'reservations' && <ReservationsTab userId={user.id} isTalent={profile.is_talent ?? false} />}
        {activeTab === 'profil' && <ProfileTab profile={profile} />}
        {activeTab === 'korys' && <KorysTab balance={profile.kory_balance} userId={user.id} />}
      </div>
    </div>
  )
}
