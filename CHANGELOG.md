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
