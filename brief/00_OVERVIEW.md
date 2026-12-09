# RideTogether — Overview

**Stage:** MVP
**Platform:** Mobile-first PWA (installable web app), with a FastAPI backend
**Product spec:** [`RideTogether-design-spec.md`](RideTogether-design-spec.md)
**Design system:** [`../design/web/ridetogether/DESIGN.md`](../design/web/ridetogether/DESIGN.md)

## Ringkasan

RideTogether membantu komunitas motor mengoordinasikan touring bersama: membuat room, bergabung
lewat kode undangan, melihat posisi anggota di peta selama perjalanan, mendapat peringatan saat
ada anggota yang tertinggal, dan melihat ringkasan ride setelah selesai. Semua anggota setara
(tidak ada peran leader/admin), sesuai *Equal-Member Product Rule* di spec.

## Keputusan stage dan platform

| Keputusan | Isi |
|---|---|
| Stage | **MVP** — web terhubung ke backend. Data yang belum lengkap atau belum tervalidasi tetap memakai mock data (lihat `.claude/rules/project-scope.md`). |
| Platform | **PWA**, bukan aplikasi Android native. Spec §9 menyarankan Kotlin/NestJS; saran itu tidak mengikat dan diganti oleh stack di `.claude/rules/architecture.md`. |
| Frontend | `apps/web` — React 18 + TypeScript + Rsbuild + Zustand + shadcn/ui, ditambah manifest dan service worker. |
| Backend | `apps/backend` — Python FastAPI. Database, auth dan realtime memakai Supabase (disiapkan lewat `supabase-init`). |

## Batasan PWA yang diterima untuk MVP

- Lokasi hanya terkirim selama app terbuka di layar; ride mode memakai Screen Wake Lock agar layar tetap menyala.
- Peringatan separasi dan SOS saat app di background terbatas (Web Push; di iOS hanya untuk PWA yang sudah di-install).
- Voice room di luar scope MVP (spec §2 "Not in MVP").

## Ruang lingkup MVP

Mengikuti spec §2 *MVP goals* dan §10 *MVP Acceptance Criteria*: room management, lobby, live
tracking, separation alerts, ride completion, privacy & safety.
