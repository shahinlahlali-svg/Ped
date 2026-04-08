'use client'

import { useEffect, useState, Suspense } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Star, MapPin, Instagram, Facebook, Globe, ExternalLink,
  ChevronRight, Gift, QrCode, ArrowLeft
} from 'lucide-react'
import { getBusinessBySlug, saveBusiness, FONT_SIZES, type Business } from '@/lib/store'
import { decodePayload } from '@/lib/encode'

// TikTok icon (inline SVG)
function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.19 8.19 0 004.79 1.54V6.77a4.85 4.85 0 01-1.03-.08z"/>
    </svg>
  )
}

function RestaurantPublicPageInner() {
  const { slug } = useParams<{ slug: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [activePhoto, setActivePhoto] = useState(0)

  useEffect(() => {
    console.log('[v0] Customer page - slug:', slug)
    // 1. Essaie de decoder depuis ?d=... (QR du flyer — fonctionne sur n'importe quel telephone)
    const encoded = searchParams.get('d')
    console.log('[v0] Encoded param:', encoded ? `${encoded.slice(0, 50)}...` : 'null')
    
    if (encoded) {
      const payload = decodePayload(encoded)
      console.log('[v0] Decoded payload:', payload ? payload.name : 'decode failed')
      
      if (payload) {
        const biz: Business = {
          id: slug, slug,
          name: payload.name,
          category: payload.category,
          slogan: payload.slogan,
          primaryColor: payload.primaryColor,
          logoUrl: payload.logoUrl,
          mainPhotoUrl: '',
          dishPhotos: [],
          promoText: payload.promoText,
          fontSize: payload.fontSize as Business['fontSize'],
          googleReviewLink: payload.googleReviewLink,
          prizes: payload.prizes.map((p, i) => ({ id: String(i), ...p })),
          socialLinks: payload.socialLinks,
          createdAt: '',
          reviewCount: 0,
        }
        saveBusiness(biz)
        setBusiness(biz)
        console.log('[v0] Business set from decoded data:', biz.name)
        setLoading(false)
        return
      }
    }
    // 2. Fallback localStorage (appareil du commercant)
    const b = getBusinessBySlug(slug)
    console.log('[v0] Fallback localStorage:', b ? b.name : 'not found')
    setBusiness(b)
    setLoading(false)
  }, [slug, searchParams])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground">
          <QrCode size={28} />
        </div>
        <h1 className="font-bold text-xl">Page introuvable</h1>
        <p className="text-muted-foreground text-sm">Ce QR code ne correspond a aucun etablissement actif.</p>
        <Link href="/" className="text-sm text-primary hover:underline">Retour a l accueil</Link>
      </div>
    )
  }

  const allPhotos = [business.mainPhotoUrl, ...business.dishPhotos].filter(Boolean)
  const primaryColor = business.primaryColor || '#d4a017'
  const fontSize = FONT_SIZES[business.fontSize] || 'text-base'

  const handleReviewClick = () => {
    // Store intent so the spin page knows the user came from a review
    sessionStorage.setItem(`spinavis_reviewed_${slug}`, '1')
    // Open Google review in new tab
    window.open(business.googleReviewLink, '_blank')
  }

  const handleReturnForSpin = () => {
    // Passe le ?d= a la page spin pour qu'elle ait aussi les donnees
    const d = searchParams.get('d')
    const url = d ? `/r/${slug}/spin?d=${d}` : `/r/${slug}/spin`
    router.push(url)
  }

  const hasSocials = Object.values(business.socialLinks).some(v => v && v.trim())

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Compact header with logo and back */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-lg mx-auto px-5 py-3 flex items-center gap-3">
          <Link href="/" className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-foreground hover:bg-secondary/70 transition-colors flex-shrink-0">
            <ArrowLeft size={16} />
          </Link>
          {business.logoUrl ? (
            <img src={business.logoUrl} alt={business.name} className="w-10 h-10 rounded-xl object-cover border flex-shrink-0" style={{ borderColor: `${primaryColor}40` }} />
          ) : (
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg font-bold flex-shrink-0" style={{ backgroundColor: primaryColor }}>
              {business.name[0]}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-sm leading-tight truncate">{business.name}</h1>
            <p className="text-xs text-muted-foreground truncate">{business.category}</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 pt-4 pb-24">
        {/* CTA — Immediatement visible (pas de scroll) */}
        <div className="card-glass rounded-2xl p-6 mb-5 text-center" style={{ border: `2px solid ${primaryColor}40` }}>
          <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: `${primaryColor}15` }}>
            <Gift size={24} style={{ color: primaryColor }} />
          </div>
          <h2 className="font-bold text-lg mb-2">Laissez votre avis et gagnez un cadeau !</h2>
          <p className="text-sm text-muted-foreground mb-5 text-balance">
            Donnez votre avis sur Google, revenez ici et tentez votre chance sur la roulette de cadeaux.
          </p>

          <a
            href={business.googleReviewLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleReviewClick}
            className="flex items-center justify-center gap-2 w-full py-4 rounded-xl font-bold text-base mb-3 transition-all hover:opacity-90 active:scale-95"
            style={{ backgroundColor: primaryColor, color: '#fff' }}
          >
            <Star size={18} fill="white" />
            Laisser mon avis Google
            <ExternalLink size={16} />
          </a>

          <button
            onClick={handleReturnForSpin}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-semibold text-sm border-2 transition-all hover:opacity-80"
            style={{ borderColor: `${primaryColor}50`, color: primaryColor }}
          >
            <Gift size={16} />
            {"J'ai deja laisse mon avis — Tourner la roulette !"}
            <ChevronRight size={16} />
          </button>

          <p className="text-xs text-muted-foreground mt-3">
            La roulette se lance apres votre retour depuis Google
          </p>
        </div>

        {/* Promo text */}
        {business.promoText && (
          <div className="card-glass rounded-2xl p-5 mb-5" style={{ borderColor: `${primaryColor}25` }}>
            <p className={`leading-relaxed ${fontSize}`} style={{ color: primaryColor }}>
              {business.promoText}
            </p>
          </div>
        )}

        {/* Stars */}
        <div className="flex items-center justify-center gap-1 mb-5">
          {[1,2,3,4,5].map(i => (
            <Star key={i} size={16} fill={primaryColor} style={{ color: primaryColor }} />
          ))}
          <span className="text-sm text-muted-foreground ml-2">{business.reviewCount} avis</span>
        </div>

        {/* Photo gallery */}
        {allPhotos.length > 1 && (
          <div className="mb-5">
            <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
              <MapPin size={14} style={{ color: primaryColor }} />
              Nos photos
            </h3>
            {/* Main photo */}
            <div className="rounded-2xl overflow-hidden aspect-video mb-2">
              <img
                src={allPhotos[activePhoto]}
                alt={`Photo ${activePhoto + 1}`}
                className="w-full h-full object-cover transition-opacity duration-300"
              />
            </div>
            {/* Thumbnails */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {allPhotos.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setActivePhoto(i)}
                  className={`flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-all
                    ${activePhoto === i ? 'opacity-100' : 'opacity-50 hover:opacity-75'}`}
                  style={{ borderColor: activePhoto === i ? primaryColor : 'transparent' }}
                >
                  <img src={p} alt={`Thumbnail ${i+1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Social links */}
        {hasSocials && (
          <div className="card-glass rounded-2xl p-5 mb-5">
            <h3 className="font-bold text-sm mb-4">Retrouvez-nous</h3>
            <div className="flex flex-wrap gap-3">
              {business.socialLinks.instagram && (
                <a href={business.socialLinks.instagram} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/70 transition-colors">
                  <Instagram size={16} style={{ color: '#E1306C' }} /> Instagram
                </a>
              )}
              {business.socialLinks.facebook && (
                <a href={business.socialLinks.facebook} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/70 transition-colors">
                  <Facebook size={16} style={{ color: '#1877F2' }} /> Facebook
                </a>
              )}
              {business.socialLinks.tiktok && (
                <a href={business.socialLinks.tiktok} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/70 transition-colors">
                  <TikTokIcon size={16} /> TikTok
                </a>
              )}
              {business.socialLinks.website && (
                <a href={business.socialLinks.website} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/70 transition-colors">
                  <Globe size={16} style={{ color: primaryColor }} /> Site web
                </a>
              )}
            </div>
          </div>
        )}

        {/* SpinAvis branding */}
        <div className="text-center pt-2">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">S</div>
            Propulse par <span className="font-semibold text-primary">SpinAvis</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function RestaurantPublicPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" /></div>}>
      <RestaurantPublicPageInner />
    </Suspense>
  )
}
