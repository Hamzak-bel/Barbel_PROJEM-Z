# Hardware Lab V2 — Checkpoint

Dal: `feature/hardware-lab-v2` · Başlangıç: `42e1012` (= `feature/hardware-lab`, `v1.0-hardware-lab`)

## Başlangıç doğrulaması (2026-12-14)
- HEAD 42e1012 doğrulandı. Baseline `npm --prefix frontend run build` başarılı.
- `frontend/src/pages/LoginPage.jsx` içinde V2 dışı, kullanıcıya ait commit edilmemiş değişiklik var (2 satır silinmiş). Dokunulmadı, commit'lere eklenmedi.
- Untracked: `oop-project.zip`, `oop-stage3.patch`, `hardware-lab-v1.zip`, `PROJECT_HANDOVER.md`, `CLAUDE_CONTINUATION_PROMPT.md` — Git'e eklenmedi.

## Durum
- [x] 1. `isolate` modu: tek parça render + raycast dışı (layer 1), Box3 merkezleme, köşe-izdüşümlü FOV kadrajı, zoom sınırları — `3358380`
- [x] 2. Sinematik geçiş, atla/tekrar oynat, reduced-motion — `3358380`
- [x] 3. Tam cihaz / Arıza odağı / Tek parça, gerçek tespit başlığı, çoklu arıza geçişi, müşteri varsayılanı isolate — `3358380`
- [x] 4. Yakın çekim model detayları (SSD, RAM, CPU/GPU, fan) — `aa42f93`
- [x] 5. Testler + `HARDWARE_LAB_V2_REPORT.md`
- [ ] Push (kullanıcı onayı bekleniyor) · main merge yok

## Devam edecek biri için
Yeni özellik yok. Kalan: gerçek MySQL tespitiyle manuel uçtan uca kontrol, atölye tezgâhından açılış, push. Ayrıntı: `HARDWARE_LAB_V2_REPORT.md`.
Test aracı (proje dışı, geçici): headless Edge + CDP betiği; yeni paket kurulmadı.

## Değişmeyenler
Backend, SQL, API sözleşmeleri, package.json/lockfile.
