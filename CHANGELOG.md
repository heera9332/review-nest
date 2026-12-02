# Changelog

All notable changes to **ReviewNest** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- **Floating WhatsApp Support (Public Website & Dashboard)**
  - Created `FloatingWhatsAppSupport` (`src/components/landing/FloatingWhatsAppSupport.tsx`), fixed to the bottom-right corner (`z-40`) with `WhatsAppIcon`, accessible labeling, and a desktop hover/focus `WhatsApp Support` tooltip pill.
  - Added `resolveSupportWhatsApp` and `buildWhatsAppSupportUrl` utilities in `src/lib/contact-utils.ts` and re-exported them from `src/lib/contact.ts`, resolving numbers in priority order (`contactSettings.whatsapp`, `contactSettings.whatsappOrderNumber[0].number`, `contactSettings.phone`, and environment/default fallback) with a pre-filled support greeting.
  - Integrated `<FloatingWhatsAppSupport />` across public website pages:
    - Home (`src/app/(frontend)/page.tsx`)
    - Contact (`src/app/(frontend)/contact/page.tsx`)
    - Shop catalog (`src/app/(frontend)/shop/page.tsx`)
    - Product detail (`src/app/(frontend)/shop/[slug]/page.tsx`)
  - Integrated `<FloatingWhatsAppSupport />` into `DashboardLayout` (`src/app/dashboard/layout.tsx`) alongside `getContactSettings()` so support is available across all vendor dashboard pages.
  - Added unit tests for `resolveSupportWhatsApp` and `buildWhatsAppSupportUrl` in `tests/int/whatsapp-order.int.spec.ts`.

## [2026-11-27]

### Added
- **Internal Feedback Notifications**: Added an internal feedback notification system for business owners (`6a0eb52`).

## [2026-11-24]

### Added
- **Notification Settings & User Creation Emails**: Added notification settings for admin email configuration and user creation notifications (`e75b1d2`).
- **Session-Based Review Prompt Selection**: Added session-based random selection of saved reviews and initial prompt index handling (`73945c5`).

### Changed
- **Authentication Flow**: Enhanced authentication flow with user session checks and admin redirection (`cfc6004`).

## [2026-11-21]

### Added
- **WhatsApp Store Ordering & Multi-Currency Support**:
  - Added `ProductOrderActions` and WhatsApp order inquiry URL builders (`08b2136`).
  - Added INR multi-currency pricing support (`05a5099`).
  - Added referral number whitelist validation (`resolveValidSharedByNumber`) and anti-XSS checks (`600de7a`).
  - Added `WhatsAppIcon` component and integrated it into `Footer` and `ProductOrderActions` (`35bb6a1`).

### Changed
- **Navigation & Footer**: Updated `Navbar` and `Footer` to use Next.js `Link` navigation, smooth scrolling, and updated contact links (`78ba73b`, `56a03ae`).

## [2026-12-02]

### Added
- **Static Generation (`generateStaticParams`) & ISR for Shop & Public Pages** (`3fe0fce`, `267b04c`)
  - Added `src/lib/shop.ts` (`getPublishedProducts`, `getPublishedProductSlugs`, `getProductBySlugOrId`, `getRelatedProducts`) and exported `generateStaticParams`, `dynamicParams = true`, and `revalidate = 3600` on `src/app/(frontend)/shop/[slug]/page.tsx`.
  - Switched `src/app/(frontend)/shop/page.tsx`, `src/app/(frontend)/page.tsx`, and `src/app/(frontend)/contact/page.tsx` to ISR (`revalidate = 3600`) with `<Header skipAuth />` (`src/components/landing/Header.tsx`) and client-side `AuthStatusBanner` (`src/components/landing/AuthStatusBanner.tsx`).
  - Created `src/components/shop/ShopReferral.tsx` (`ShopReferralProvider`, `ReferralLink`, `ReferralProductOrderActions`, `ReferralFloatingWhatsAppSupport`) to preserve `?shared-by=` referral routing and XSS whitelist validation client-side on static shop pages.
  - Added centralized on-demand revalidation hooks in `src/lib/revalidate.ts` wired into `products` and `variants` (`src/payload.config.ts`), `ContactSettings` (`src/globals/ContactSettings.ts`), `Businesses` (`src/collections/Businesses.ts`), and `Media` (`src/collections/Media.ts`), while passing `context: { disableRevalidate: true }` on analytics stat updates in `src/app/api/track/route.ts` and `src/app/api/feedback/route.ts`.
  - Added integration tests in `tests/int/shop-static.int.spec.tsx` and `tests/int/isr-revalidation.int.spec.tsx`.

### Changed
- **Shop Product Grid Layout** (`00f28f4`): Expanded product grids on `/shop` and related products on `/shop/[slug]` to 4 columns on desktop and removed the static currency badge.

### Fixed
- **Notification Settings & Email Delivery Reliability** (`00cee6a`)
  - Updated `src/lib/email.ts` (`getAdminNotificationConfig`, `getAdminNotificationEmails`) to respect `notifyOnNewBusiness` and `notifyOnNewVendor` flags in `NotificationSettings` (`src/globals/NotificationSettings.ts`), deliver to both `adminEmail` and `additionalAdminEmails`, retry transient SMTP connection errors (`ECONNECTION`, `ECONNRESET`, `ETIMEDOUT`, `ESOCKET`), and skip unmocked live SMTP calls during Vitest runs.
  - Awaited sequential email delivery inside `afterChange` hooks in `src/collections/Users.ts` and `src/collections/Businesses.ts` as well as `src/app/api/feedback/route.ts` so emails complete before HTTP responses finish and do not open competing TLS connections.
  - Fixed `tests/int/email.int.spec.ts` to snapshot and restore `notification-settings` instead of overwriting the saved `adminEmail` in MongoDB, and added coverage for `additionalAdminEmails` and opt-out checkboxes.

## [2026-11-27]

### Added
- **Internal Feedback Notifications**: Added an internal feedback notification system for business owners (`6a0eb52`).

## [2026-11-24]

### Added
- **Notification Settings & User Creation Emails**: Added notification settings for admin email configuration and user creation notifications (`e75b1d2`).
- **Session-Based Review Prompt Selection**: Added session-based random selection of saved reviews and initial prompt index handling (`73945c5`).

### Changed
- **Authentication Flow**: Enhanced authentication flow with user session checks and admin redirection (`cfc6004`).

## [2026-11-21]

### Added
- **WhatsApp Store Ordering & Multi-Currency Support**:
  - Added `ProductOrderActions` and WhatsApp order inquiry URL builders (`08b2136`).
  - Added INR multi-currency pricing support (`05a5099`).
  - Added referral number whitelist validation (`resolveValidSharedByNumber`) and anti-XSS checks (`600de7a`).
  - Added `WhatsAppIcon` component and integrated it into `Footer` and `ProductOrderActions` (`35bb6a1`).

### Changed
- **Navigation & Footer**: Updated `Navbar` and `Footer` to use Next.js `Link` navigation, smooth scrolling, and updated contact links (`78ba73b`, `56a03ae`).
