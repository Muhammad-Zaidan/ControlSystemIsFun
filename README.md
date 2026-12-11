# ControlSystemIsFun — KendaliLab

**ID** · Situs belajar sistem kendali dari nol sampai mahir, dengan **E-Trainer** interaktif (simulasi plant nonlinear real-time di peramban).
**EN** · A website for learning control systems from zero to expert, with an interactive **E-Trainer** (real-time nonlinear plant simulation in the browser).

## Isi / Contents

| | |
|---|---|
| Materi / Lessons | L0–L3 lengkap (19 bab, dwibahasa, visual interaktif, kuis). L4–L11 terdaftar sebagai "segera hadir". |
| E-Trainer | 7 plant: motor DC (kecepatan & posisi), massa–pegas–peredam, tangki (Torricelli), oven (2-kapasitas + tunda), bola–balok, pendulum terbalik. Mode manual / on-off / PID / LQR. |
| Analisis | Respons step (nonlinear vs prediksi linear), root locus (klik untuk memilih K), Bode + margin, peta kutub-nol, model (G(s), C(s), ruang keadaan). |
| Misi | 9 misi berbintang dengan target terukur. |
| Kode | Penalaan → C (mikrokontroler), IEC 61131-3 Structured Text (PLC), Python. |

Semua numerik ditulis sendiri (tanpa pustaka kendali): akar polinomial (Aberth), Padé, `expm`, ZOH `c2d`, root locus, Bode, margin, Routh, PID diskret dengan anti-windup, DLQR (doubling), RK4.

## Pengembangan / Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest: numerik, kestabilan plant, misi dapat diselesaikan
npm run build      # -> dist/
```

## Deploy

Situs statis (`dist/`), router berbasis hash, jadi tidak perlu konfigurasi server.

- **Vercel**: impor repo → framework "Vite" → build `npm run build`, output `dist` (`vercel.json` sudah ada).
- **Netlify**: impor repo → `netlify.toml` sudah mengatur build & publish.

## Struktur

```
src/lib/control   toolbox numerik (tf, ss, analisis, PID, LQR)
src/lib/sim       model plant + mesin simulasi
src/trainer       halaman E-Trainer, panel analisis, misi, generator kode
src/content       kurikulum & isi bab (dwibahasa)
src/lesson        perender bab + widget interaktif
src/components    Plot (canvas), animasi plant, UI
```

## Referensi

Ogata, *Modern Control Engineering*; Nise, *Control Systems Engineering*; Franklin–Powell–Emami-Naeini, *Feedback Control of Dynamic Systems*; Åström–Murray, *Feedback Systems*.
