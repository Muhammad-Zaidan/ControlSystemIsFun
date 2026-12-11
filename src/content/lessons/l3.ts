import type { Lesson } from '../types'

export const l3: Lesson[] = [
  {
    id: 'l3-1',
    title: { id: 'Respons sistem orde satu', en: 'First-order system response' },
    summary: { id: 'Step, ramp, dan impuls pada sistem paling sederhana — serta cara mengidentifikasi K dan τ dari data.', en: 'Step, ramp and impulse on the simplest system — and how to identify K and τ from data.' },
    minutes: 12,
    objectives: [
      { id: 'Membaca K dan τ langsung dari grafik respons step', en: 'Read K and τ straight from a step-response plot' },
      { id: 'Menghitung waktu naik dan waktu tunak orde satu', en: 'Compute the rise and settling time of a first-order system' },
    ],
    blocks: [
      { t: 'math', tex: 'G(s)=\\frac{K}{\\tau s+1},\\qquad p=-\\frac{1}{\\tau}' },
      { t: 'table', head: [{ id: 'Ukuran', en: 'Measure' }, { id: 'Rumus', en: 'Formula' }], rows: [
        [{ id: 'Waktu naik 10–90%', en: 'Rise time 10–90%' }, '$t_r = \\tau\\ln 9 \\approx 2.2\\tau$'],
        [{ id: 'Waktu tunak 2%', en: 'Settling time 2%' }, '$t_s = \\tau\\ln 50 \\approx 3.9\\tau \\approx 4\\tau$'],
        [{ id: 'Overshoot', en: 'Overshoot' }, { id: '0% (tidak pernah)', en: '0% (never)' }],
        [{ id: 'Kemiringan awal', en: 'Initial slope' }, '$\\dot y(0) = KA/\\tau$'],
      ] },
      { t: 'widget', name: 'firstorder', props: { identify: true }, caption: { id: 'Identifikasi sistem: baca nilai akhir (→ K) dan waktu ketika keluaran mencapai 63,2% (→ τ).', en: 'System identification: read the final value (→ K) and the time when the output reaches 63.2% (→ τ).' } },
      { t: 'key', c: { id: 'Semakin jauh kutub $-1/\\tau$ dari sumbu imajiner, semakin cepat sistem. Prinsip “jarak kutub = kecepatan” berlaku untuk sistem orde berapa pun.', en: 'The further the pole $-1/\\tau$ is from the imaginary axis, the faster the system. The principle “pole distance = speed” holds for systems of any order.' } },
      { t: 'example', title: { id: 'Identifikasi dari data eksperimen', en: 'Identification from experimental data' }, steps: [
        { id: 'Heater diberi step 50% → suhu naik dari 25 °C ke 125 °C.', en: 'A heater gets a 50% step → temperature rises from 25 °C to 125 °C.' },
        { id: '$K = \\Delta y/\\Delta u = 100/50 = 2$ °C/%.', en: '$K = \\Delta y/\\Delta u = 100/50 = 2$ °C/%.' },
        { id: '63,2% dari 100 °C = 63,2 °C → suhu 88,2 °C tercapai pada t = 140 s → $\\tau = 140$ s.', en: '63.2% of 100 °C = 63.2 °C → 88.2 °C is reached at t = 140 s → $\\tau = 140$ s.' },
        { id: 'Model: $G(s)=\\dfrac{2}{140s+1}$.', en: 'Model: $G(s)=\\dfrac{2}{140s+1}$.' },
      ] },
    ],
    quiz: [
      {
        q: { id: 'Sistem dengan τ = 0,5 s mencapai tunak 2% kira-kira dalam…', en: 'A system with τ = 0.5 s settles (2%) in roughly…' },
        options: ['0.5 s', '1.1 s', '2 s'],
        answer: 2,
        explain: { id: 'tₛ ≈ 4τ = 2 s.', en: 'tₛ ≈ 4τ = 2 s.' },
      },
    ],
  },
  {
    id: 'l3-2',
    title: { id: 'Sistem orde dua: ζ dan ωₙ', en: 'Second-order systems: ζ and ωₙ' },
    summary: { id: 'Dua angka yang mengatur seluruh perilaku: rasio redaman dan frekuensi alami.', en: 'Two numbers that govern everything: the damping ratio and the natural frequency.' },
    minutes: 20,
    objectives: [
      { id: 'Menghubungkan ζ dan ωₙ dengan letak kutub', en: 'Relate ζ and ωₙ to pole locations' },
      { id: 'Mengklasifikasi respons: teredam kurang, kritis, lebih', en: 'Classify responses: under-, critically and over-damped' },
    ],
    blocks: [
      { t: 'math', tex: 'G(s)=\\frac{\\omega_n^2}{s^2+2\\zeta\\omega_n s+\\omega_n^2},\\qquad p_{1,2}=-\\zeta\\omega_n \\pm j\\,\\omega_n\\sqrt{1-\\zeta^2}' },
      { t: 'p', c: { id: 'Dalam bidang-s, kutub kompleks berada pada jarak $\\omega_n$ dari titik asal, dan sudut $\\beta=\\arccos\\zeta$ terhadap sumbu real negatif. Bagian realnya $\\sigma=\\zeta\\omega_n$ menentukan laju peluruhan; bagian imajinernya $\\omega_d=\\omega_n\\sqrt{1-\\zeta^2}$ adalah frekuensi osilasi teredam.', en: 'In the s-plane, the complex poles sit at distance $\\omega_n$ from the origin, at angle $\\beta=\\arccos\\zeta$ from the negative real axis. The real part $\\sigma=\\zeta\\omega_n$ sets the decay rate; the imaginary part $\\omega_d=\\omega_n\\sqrt{1-\\zeta^2}$ is the damped oscillation frequency.' } },
      { t: 'widget', name: 'second', caption: { id: 'Geser ζ: kutub berputar di busur lingkaran berjari-jari ωₙ. Geser ωₙ: kutub menjauh dari asal pada sudut yang sama → bentuk respons sama, hanya lebih cepat.', en: 'Move ζ: the poles rotate along an arc of radius ωₙ. Move ωₙ: the poles move away from the origin at the same angle → same shape, just faster.' } },
      { t: 'table', head: ['ζ', { id: 'Nama', en: 'Name' }, { id: 'Kutub', en: 'Poles' }, { id: 'Respons step', en: 'Step response' }], rows: [
        ['$0$', { id: 'Tak teredam', en: 'Undamped' }, { id: 'imajiner murni', en: 'purely imaginary' }, { id: 'osilasi abadi', en: 'everlasting oscillation' }],
        ['$0<\\zeta<1$', { id: 'Teredam kurang', en: 'Underdamped' }, { id: 'kompleks sekawan', en: 'complex conjugate' }, { id: 'overshoot, berosilasi lalu tenang', en: 'overshoots, rings, then settles' }],
        ['$1$', { id: 'Teredam kritis', en: 'Critically damped' }, { id: 'real kembar', en: 'real, repeated' }, { id: 'tercepat tanpa overshoot', en: 'fastest without overshoot' }],
        ['$\\zeta>1$', { id: 'Teredam lebih', en: 'Overdamped' }, { id: 'dua real berbeda', en: 'two distinct real' }, { id: 'lamban, tanpa overshoot', en: 'sluggish, no overshoot' }],
      ] },
      { t: 'key', c: { id: 'Banyak sistem orde tinggi berperilaku “mirip orde dua” karena dua kutubnya dominan. Karena itu, spesifikasi industri (overshoot, waktu tunak) hampir selalu diterjemahkan ke target ζ dan ωₙ.', en: 'Many higher-order systems behave “like second order” because two of their poles dominate. That is why industrial specifications (overshoot, settling time) are almost always translated into target ζ and ωₙ.' } },
    ],
    quiz: [
      {
        q: { id: 'Kutub di $-3 \\pm j4$. Berapa ωₙ dan ζ?', en: 'Poles at $-3 \\pm j4$. What are ωₙ and ζ?' },
        options: ['ωₙ = 5, ζ = 0.6', 'ωₙ = 4, ζ = 0.75', 'ωₙ = 7, ζ = 0.43'],
        answer: 0,
        explain: { id: 'ωₙ = |p| = √(9+16) = 5; ζ = σ/ωₙ = 3/5 = 0,6.', en: 'ωₙ = |p| = √(9+16) = 5; ζ = σ/ωₙ = 3/5 = 0.6.' },
      },
    ],
  },
  {
    id: 'l3-3',
    title: { id: 'Spesifikasi respons transien', en: 'Transient response specifications' },
    summary: { id: 'Overshoot, waktu puncak, waktu naik, waktu tunak — dan rumus yang menghubungkannya dengan kutub.', en: 'Overshoot, peak time, rise time, settling time — and the formulas linking them to the poles.' },
    minutes: 18,
    objectives: [
      { id: 'Menghitung %OS, tₚ, tₛ dari ζ dan ωₙ', en: 'Compute %OS, tₚ, tₛ from ζ and ωₙ' },
      { id: 'Menerjemahkan spesifikasi menjadi daerah kutub yang diizinkan', en: 'Translate specifications into an allowed pole region' },
    ],
    blocks: [
      { t: 'math', tex: '\\%OS = 100\\,e^{-\\pi\\zeta/\\sqrt{1-\\zeta^2}},\\qquad t_p=\\frac{\\pi}{\\omega_n\\sqrt{1-\\zeta^2}},\\qquad t_s\\approx\\frac{4}{\\zeta\\omega_n}\\;(2\\%)' },
      { t: 'widget', name: 'second', props: { specs: true }, caption: { id: 'Garis bantu pada grafik menunjukkan tₚ, %OS, dan tₛ. Bandingkan dengan nilai hasil rumus di bawahnya.', en: 'Guide lines on the plot show tₚ, %OS and tₛ. Compare them with the formula values below.' } },
      { t: 'p', c: { id: 'Perhatikan bahwa **overshoot hanya bergantung pada ζ** (sudut kutub), sedangkan **waktu tunak hanya bergantung pada σ = ζωₙ** (jarak kutub dari sumbu imajiner). Setiap spesifikasi menjadi daerah di bidang-s:', en: 'Notice that **overshoot depends only on ζ** (the pole angle), while **settling time depends only on σ = ζωₙ** (distance from the imaginary axis). Each specification becomes a region of the s-plane:' } },
      { t: 'list', items: [
        { id: '%OS ≤ X → ζ ≥ ζ_min → kutub di dalam **kerucut** bersudut $\\arccos\\zeta_{min}$.', en: '%OS ≤ X → ζ ≥ ζ_min → poles inside a **cone** of half-angle $\\arccos\\zeta_{min}$.' },
        { id: 'tₛ ≤ T → σ ≥ 4/T → kutub **di kiri garis vertikal** $\\operatorname{Re}\\,s=-4/T$.', en: 'tₛ ≤ T → σ ≥ 4/T → poles **left of the vertical line** $\\operatorname{Re}\\,s=-4/T$.' },
        { id: 'tₚ ≤ T → ω_d ≥ π/T → kutub **di luar pita horizontal** $|\\operatorname{Im}\\,s|<\\pi/T$.', en: 'tₚ ≤ T → ω_d ≥ π/T → poles **outside the horizontal band** $|\\operatorname{Im}\\,s|<\\pi/T$.' },
      ] },
      { t: 'example', title: { id: 'Dari spesifikasi ke kutub', en: 'From specifications to poles' }, steps: [
        { id: 'Spesifikasi: %OS ≤ 10%, tₛ ≤ 2 s.', en: 'Spec: %OS ≤ 10%, tₛ ≤ 2 s.' },
        { id: 'Dari rumus OS: $\\zeta = \\dfrac{-\\ln(0.1)}{\\sqrt{\\pi^2+\\ln^2(0.1)}} \\approx 0.59$.', en: 'From the OS formula: $\\zeta = \\dfrac{-\\ln(0.1)}{\\sqrt{\\pi^2+\\ln^2(0.1)}} \\approx 0.59$.' },
        { id: '$\\sigma \\ge 4/2 = 2$ → $\\omega_n \\ge 2/0.59 \\approx 3.4$ rad/s.', en: '$\\sigma \\ge 4/2 = 2$ → $\\omega_n \\ge 2/0.59 \\approx 3.4$ rad/s.' },
        { id: 'Kutub target: $-2 \\pm j2.7$. Tugas perancang: memilih pengendali yang menempatkan kutub loop tertutup di sana.', en: 'Target poles: $-2 \\pm j2.7$. The designer’s job: pick a controller that places the closed-loop poles there.' },
      ] },
      { t: 'trainer', plant: 'motor-position', c: { id: 'Di E-Trainer, tab *Pole–zero* menampilkan ζ dan ωₙ setiap kutub loop tertutup — cocokkan dengan overshoot yang terukur di tab *Respons step*.', en: 'In the E-Trainer, the *Pole–zero* tab shows ζ and ωₙ of each closed-loop pole — match them with the overshoot measured in the *Step response* tab.' } },
    ],
    quiz: [
      {
        q: { id: 'ζ = 0,5. Berapa overshoot?', en: 'ζ = 0.5. What is the overshoot?' },
        options: ['≈ 4%', '≈ 16%', '≈ 50%'],
        answer: 1,
        explain: { id: '100·e^{−π·0,5/√0,75} ≈ 16,3%.', en: '100·e^{−π·0.5/√0.75} ≈ 16.3%.' },
      },
      {
        q: { id: 'Untuk memperkecil waktu tunak tanpa mengubah overshoot, kutub harus…', en: 'To shorten the settling time without changing the overshoot, the poles must…' },
        options: [{ id: 'bergerak menjauh dari asal pada sudut yang sama', en: 'move away from the origin at the same angle' }, { id: 'bergerak ke kanan', en: 'move right' }, { id: 'mendekati sumbu real', en: 'approach the real axis' }],
        answer: 0,
        explain: { id: 'Sudut tetap → ζ tetap → %OS tetap; ωₙ naik → σ naik → tₛ turun.', en: 'Same angle → same ζ → same %OS; larger ωₙ → larger σ → smaller tₛ.' },
      },
    ],
  },
  {
    id: 'l3-4',
    title: { id: 'Sistem orde tinggi dan kutub dominan', en: 'Higher-order systems and dominant poles' },
    summary: { id: 'Kapan kutub tambahan boleh diabaikan — dan kapan tidak.', en: 'When extra poles may be ignored — and when not.' },
    minutes: 12,
    objectives: [
      { id: 'Menjelaskan konsep kutub dominan', en: 'Explain the concept of dominant poles' },
      { id: 'Menilai pengaruh kutub dan zero tambahan', en: 'Judge the effect of an extra pole or zero' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Respons sistem orde-n adalah jumlah mode $e^{p_i t}$. Mode dari kutub yang jauh di kiri meluruh sangat cepat dan hanya memengaruhi awal respons. Kutub yang paling dekat sumbu imajiner bertahan paling lama — mereka **dominan**.', en: 'An n-th order response is a sum of modes $e^{p_i t}$. Modes from poles far to the left decay very fast and only affect the start. The poles closest to the imaginary axis last longest — they **dominate**.' } },
      { t: 'key', c: { id: 'Aturan praktis: kutub tambahan yang bagian realnya **≥ 5× lebih jauh** dari kutub dominan boleh diabaikan (dengan menjaga penguatan DC).', en: 'Rule of thumb: an extra pole whose real part is **≥ 5× further** than the dominant poles may be neglected (keeping the DC gain).' } },
      { t: 'widget', name: 'dominant', caption: { id: 'Sistem orde dua (ζ = 0,5; ωₙ = 1) ditambah kutub ketiga di s = −p₃. Geser p₃ mendekati sumbu: respons melambat dan overshoot berkurang.', en: 'A second-order system (ζ = 0.5; ωₙ = 1) plus a third pole at s = −p₃. Move p₃ toward the axis: the response slows and overshoot shrinks.' } },
      { t: 'warn', c: { id: 'Zero yang dekat dengan kutub dominan justru **menambah overshoot** (zero di kiri) atau menyebabkan **undershoot** awal (zero di kanan, sistem *non-minimum phase* — misalnya ketinggian air boiler yang mula-mula turun saat air dingin dimasukkan).', en: 'A zero near the dominant poles **increases overshoot** (left-half-plane zero) or causes an initial **undershoot** (right-half-plane zero, a *non-minimum-phase* system — e.g. boiler drum level that first drops when cold feedwater enters).' } },
    ],
    quiz: [
      {
        q: { id: 'Kutub dominan di −1 ± j1. Kutub ketiga di −20. Bolehkah diabaikan?', en: 'Dominant poles at −1 ± j1. A third pole at −20. May it be neglected?' },
        options: [{ id: 'Ya, 20× lebih jauh', en: 'Yes, it is 20× further' }, { id: 'Tidak, semua kutub penting', en: 'No, all poles matter' }],
        answer: 0,
        explain: { id: '20 ≫ 5 × 1. Mode e^{−20t} hilang dalam ≈ 0,2 s.', en: '20 ≫ 5 × 1. The mode e^{−20t} vanishes within ≈ 0.2 s.' },
      },
    ],
  },
  {
    id: 'l3-5',
    title: { id: 'Galat keadaan tunak dan tipe sistem', en: 'Steady-state error and system type' },
    summary: { id: 'Mengapa kendali P selalu meleset sedikit, dan bagaimana integrator menghapus galat.', en: 'Why P control always misses a bit, and how an integrator removes the error.' },
    minutes: 18,
    objectives: [
      { id: 'Menghitung galat tunak dengan teorema nilai akhir', en: 'Compute steady-state error with the final value theorem' },
      { id: 'Menentukan tipe sistem dan konstanta galat Kp, Kv, Ka', en: 'Determine the system type and error constants Kp, Kv, Ka' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Untuk umpan balik satuan, galat $E(s)=\\dfrac{R(s)}{1+L(s)}$. Dengan teorema nilai akhir:', en: 'For unity feedback, the error is $E(s)=\\dfrac{R(s)}{1+L(s)}$. With the final value theorem:' } },
      { t: 'math', tex: 'e_{ss}=\\lim_{s\\to0}\\frac{s\\,R(s)}{1+L(s)}' },
      { t: 'p', c: { id: '**Tipe sistem** = jumlah integrator murni ($1/s$) di dalam $L(s)$. Semakin tinggi tipenya, semakin “pintar” loop dalam mengikuti masukan yang berubah.', en: 'The **system type** = the number of pure integrators ($1/s$) in $L(s)$. The higher the type, the “smarter” the loop at following changing inputs.' } },
      { t: 'table', head: [{ id: 'Tipe', en: 'Type' }, { id: 'Step', en: 'Step' }, 'Ramp', { id: 'Parabola', en: 'Parabola' }], rows: [
        ['0', '$\\dfrac{1}{1+K_p}$', '$\\infty$', '$\\infty$'],
        ['1', '$0$', '$\\dfrac{1}{K_v}$', '$\\infty$'],
        ['2', '$0$', '$0$', '$\\dfrac{1}{K_a}$'],
      ] },
      { t: 'math', tex: 'K_p=\\lim_{s\\to0}L(s),\\qquad K_v=\\lim_{s\\to0}sL(s),\\qquad K_a=\\lim_{s\\to0}s^2L(s)' },
      { t: 'widget', name: 'sserror', caption: { id: 'Pilih tipe sistem dan jenis masukan; naikkan K. Galat tipe-0 terhadap step mengecil tetapi tidak pernah nol.', en: 'Choose the system type and input; raise K. A type-0 error to a step shrinks but never reaches zero.' } },
      { t: 'key', c: { id: 'Inilah alasan utama aksi **Integral** pada PID: menambah satu integrator menaikkan tipe sistem, sehingga galat terhadap setpoint konstan menjadi **nol** — walau ada gangguan beban konstan.', en: 'This is the main reason for the **Integral** action in PID: adding an integrator raises the system type, so the error to a constant setpoint becomes **zero** — even with a constant load disturbance.' } },
      { t: 'trainer', plant: 'motor-speed', mission: 'm-speed-pi', c: { id: 'Buktikan sendiri di misi “Hapus galat dengan aksi Integral”.', en: 'Prove it yourself in the mission “Kill the error with Integral action”.' } },
    ],
    quiz: [
      {
        q: { id: '$L(s)=\\dfrac{10}{(s+1)(s+2)}$, masukan step satuan. $e_{ss}$ = …', en: '$L(s)=\\dfrac{10}{(s+1)(s+2)}$, unit step input. $e_{ss}$ = …' },
        options: ['0', '1/6', '1/11'],
        answer: 1,
        explain: { id: 'Kp = L(0) = 10/2 = 5 → e = 1/(1+5) = 1/6.', en: 'Kp = L(0) = 10/2 = 5 → e = 1/(1+5) = 1/6.' },
      },
      {
        q: { id: 'Sistem tipe-1 diberi masukan ramp. Galat tunaknya…', en: 'A type-1 system gets a ramp input. Its steady-state error is…' },
        options: [{ id: 'nol', en: 'zero' }, { id: 'konstan 1/Kv', en: 'a constant 1/Kv' }, { id: 'tak hingga', en: 'infinite' }],
        answer: 1,
        explain: { id: 'Lihat tabel: tipe 1, ramp → 1/Kv.', en: 'See the table: type 1, ramp → 1/Kv.' },
      },
    ],
  },
]
