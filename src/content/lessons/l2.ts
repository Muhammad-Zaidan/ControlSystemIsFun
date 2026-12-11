import type { Lesson } from '../types'

export const l2: Lesson[] = [
  {
    id: 'l2-1',
    title: { id: 'Sistem mekanik: massa, pegas, peredam', en: 'Mechanical systems: mass, spring, damper' },
    summary: { id: 'Dari hukum Newton ke fungsi alih orde dua — model dasar suspensi dan getaran.', en: 'From Newton’s law to a second-order transfer function — the basic model of suspension and vibration.' },
    minutes: 18,
    objectives: [
      { id: 'Menurunkan persamaan gerak dengan diagram benda bebas', en: 'Derive the equation of motion with a free-body diagram' },
      { id: 'Mendapatkan fungsi alih X(s)/F(s)', en: 'Obtain the transfer function X(s)/F(s)' },
      { id: 'Menghubungkan m, c, k dengan ζ dan ωₙ', en: 'Relate m, c, k to ζ and ωₙ' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Tiga elemen dasar mekanik translasi masing-masing menghasilkan gaya yang berlawanan dengan gerak:', en: 'The three basic elements of translational mechanics each produce a force opposing motion:' } },
      { t: 'table', head: [{ id: 'Elemen', en: 'Element' }, { id: 'Hukum', en: 'Law' }, { id: 'Menyimpan / membuang', en: 'Stores / dissipates' }], rows: [
        [{ id: 'Massa m', en: 'Mass m' }, '$F = m\\ddot x$', { id: 'menyimpan energi kinetik', en: 'stores kinetic energy' }],
        [{ id: 'Pegas k', en: 'Spring k' }, '$F = kx$', { id: 'menyimpan energi potensial', en: 'stores potential energy' }],
        [{ id: 'Peredam c', en: 'Damper c' }, '$F = c\\dot x$', { id: 'membuang energi jadi panas', en: 'dissipates energy as heat' }],
      ] },
      { t: 'p', c: { id: 'Hukum Newton II pada massa: jumlah gaya = massa × percepatan.', en: 'Newton’s second law on the mass: sum of forces = mass × acceleration.' } },
      { t: 'math', tex: 'm\\ddot x = F - c\\dot x - kx\\;\\Longrightarrow\\; \\frac{X(s)}{F(s)} = \\frac{1}{ms^2+cs+k} = \\frac{1/k\\;\\omega_n^2}{s^2+2\\zeta\\omega_n s+\\omega_n^2}' },
      { t: 'math', tex: '\\omega_n=\\sqrt{\\frac{k}{m}},\\qquad \\zeta=\\frac{c}{2\\sqrt{km}}' },
      { t: 'widget', name: 'msd', caption: { id: 'ζ < 1: berosilasi (teredam kurang). ζ = 1: paling cepat tanpa overshoot (teredam kritis). ζ > 1: lamban (teredam lebih).', en: 'ζ < 1: oscillates (underdamped). ζ = 1: fastest without overshoot (critically damped). ζ > 1: sluggish (overdamped).' } },
      { t: 'analogy', c: { id: 'Shockbreaker motor yang bocor olinya (c kecil) membuat motor “mengayun” setelah melewati polisi tidur. Shockbreaker yang terlalu keras (c besar) membuat setiap benturan terasa kaku. Insinyur suspensi mengincar ζ sekitar 0,3–0,7.', en: 'A motorcycle shock absorber that leaks oil (small c) makes the bike “bounce” after a speed bump. One that is too stiff (large c) makes every bump harsh. Suspension engineers aim for ζ around 0.3–0.7.' } },
      { t: 'trainer', plant: 'mass-spring', mission: 'm-msd', c: { id: 'Misi “Redam suspensi”: gunakan Kd sebagai peredam elektronik.', en: 'Mission “Damp the suspension”: use Kd as an electronic damper.' } },
    ],
    quiz: [
      {
        q: { id: 'Jika massa m diperbesar 4×, frekuensi alami ωₙ menjadi…', en: 'If the mass m is increased 4×, the natural frequency ωₙ becomes…' },
        options: [{ id: '2× lebih besar', en: '2× larger' }, { id: 'setengahnya', en: 'half' }, { id: '4× lebih kecil', en: '4× smaller' }],
        answer: 1,
        explain: { id: 'ωₙ = √(k/m): m × 4 → ωₙ × 1/2.', en: 'ωₙ = √(k/m): m × 4 → ωₙ × 1/2.' },
      },
      {
        q: { id: 'Dengan m = 1, k = 16, berapa c agar teredam kritis (ζ = 1)?', en: 'With m = 1, k = 16, what c gives critical damping (ζ = 1)?' },
        options: ['4', '8', '16'],
        answer: 1,
        explain: { id: 'c = 2ζ√(km) = 2·1·4 = 8.', en: 'c = 2ζ√(km) = 2·1·4 = 8.' },
      },
    ],
  },
  {
    id: 'l2-2',
    title: { id: 'Sistem listrik dan analogi lintas-domain', en: 'Electrical systems and cross-domain analogies' },
    summary: { id: 'RC dan RLC — dan mengapa rangkaian listrik, pegas, dan tangki air ternyata “saudara kembar”.', en: 'RC and RLC — and why circuits, springs and water tanks turn out to be “twins”.' },
    minutes: 15,
    objectives: [
      { id: 'Menurunkan fungsi alih rangkaian RC dan RLC', en: 'Derive the transfer functions of RC and RLC circuits' },
      { id: 'Memakai analogi gaya–tegangan antar domain fisik', en: 'Use the force–voltage analogy between physical domains' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Hukum Kirchhoff tegangan pada rangkaian RC seri (keluaran = tegangan kapasitor):', en: 'Kirchhoff’s voltage law on a series RC circuit (output = capacitor voltage):' } },
      { t: 'math', tex: 'v_{in} = Ri + v_C,\\quad i = C\\dot v_C\\;\\Longrightarrow\\; RC\\,\\dot v_C + v_C = v_{in}\\;\\Longrightarrow\\; \\frac{V_C(s)}{V_{in}(s)}=\\frac{1}{RCs+1}' },
      { t: 'widget', name: 'rc', caption: { id: 'RC adalah filter lolos-rendah paling dasar sekaligus sistem orde satu klasik dengan τ = RC.', en: 'RC is both the most basic low-pass filter and the classic first-order system with τ = RC.' } },
      { t: 'p', c: { id: 'Untuk RLC seri dengan keluaran tegangan kapasitor:', en: 'For a series RLC with the capacitor voltage as output:' } },
      { t: 'math', tex: '\\frac{V_C(s)}{V_{in}(s)}=\\frac{1}{LCs^2+RCs+1},\\qquad \\omega_n=\\frac{1}{\\sqrt{LC}},\\quad \\zeta=\\frac{R}{2}\\sqrt{\\frac{C}{L}}' },
      { t: 'key', c: { id: 'Bentuk persamaannya **identik** dengan massa–pegas–peredam. Alam memakai matematika yang sama di banyak domain — itulah mengapa satu teori kendali bisa dipakai untuk motor, proses kimia, maupun pesawat.', en: 'The equation has **exactly the same form** as the mass–spring–damper. Nature uses the same mathematics in many domains — that is why one control theory serves motors, chemical processes and aircraft alike.' } },
      { t: 'table', head: [{ id: 'Mekanik', en: 'Mechanical' }, { id: 'Listrik', en: 'Electrical' }, { id: 'Fluida', en: 'Fluid' }, { id: 'Termal', en: 'Thermal' }], rows: [
        [{ id: 'Gaya F', en: 'Force F' }, { id: 'Tegangan v', en: 'Voltage v' }, { id: 'Tekanan p', en: 'Pressure p' }, { id: 'Suhu T', en: 'Temperature T' }],
        [{ id: 'Kecepatan v', en: 'Velocity v' }, { id: 'Arus i', en: 'Current i' }, { id: 'Debit q', en: 'Flow q' }, { id: 'Laju panas q', en: 'Heat flow q' }],
        [{ id: 'Massa m', en: 'Mass m' }, { id: 'Induktor L', en: 'Inductor L' }, { id: 'Inertans fluida', en: 'Fluid inertance' }, '—'],
        [{ id: 'Pegas 1/k', en: 'Spring 1/k' }, { id: 'Kapasitor C', en: 'Capacitor C' }, { id: 'Luas tangki A/ρg', en: 'Tank area A/ρg' }, { id: 'Kapasitas panas C', en: 'Heat capacity C' }],
        [{ id: 'Peredam c', en: 'Damper c' }, { id: 'Resistor 1/R', en: 'Resistor 1/R' }, { id: 'Hambatan pipa', en: 'Pipe resistance' }, { id: 'Hambatan termal', en: 'Thermal resistance' }],
      ] },
    ],
    quiz: [
      {
        q: { id: 'R = 10 kΩ dan C = 100 µF. Berapa konstanta waktunya?', en: 'R = 10 kΩ and C = 100 µF. What is the time constant?' },
        options: ['0.1 s', '1 s', '10 s'],
        answer: 1,
        explain: { id: 'τ = RC = 10⁴ · 10⁻⁴ = 1 s.', en: 'τ = RC = 10⁴ · 10⁻⁴ = 1 s.' },
      },
      {
        q: { id: 'Dalam analogi gaya–tegangan, massa setara dengan…', en: 'In the force–voltage analogy, mass corresponds to…' },
        options: [{ id: 'Kapasitor', en: 'Capacitor' }, { id: 'Induktor', en: 'Inductor' }, { id: 'Resistor', en: 'Resistor' }],
        answer: 1,
        explain: { id: 'F = m·dv/dt ↔ v = L·di/dt.', en: 'F = m·dv/dt ↔ v = L·di/dt.' },
      },
    ],
  },
  {
    id: 'l2-3',
    title: { id: 'Motor DC: sistem elektromekanik', en: 'The DC motor: an electromechanical system' },
    summary: { id: 'Dua persamaan yang saling terkait — listrik dan mekanik — menghasilkan aktuator paling populer di dunia.', en: 'Two coupled equations — electrical and mechanical — make the world’s most popular actuator.' },
    minutes: 18,
    objectives: [
      { id: 'Menurunkan model motor DC magnet permanen', en: 'Derive the model of a permanent-magnet DC motor' },
      { id: 'Mendapatkan fungsi alih kecepatan dan posisi', en: 'Obtain the speed and position transfer functions' },
      { id: 'Memahami peran ggl balik (back-EMF)', en: 'Understand the role of back-EMF' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Motor DC mengubah tegangan menjadi torsi. Dua hukum fisika bekerja bersamaan:', en: 'A DC motor turns voltage into torque. Two physical laws act together:' } },
      { t: 'list', items: [
        { id: '**Sisi listrik** (Kirchhoff): $L\\,\\dot i = V - R\\,i - K\\omega$. Suku $K\\omega$ adalah **ggl balik** — motor yang berputar juga berperan sebagai generator yang melawan tegangan suplai.', en: '**Electrical side** (Kirchhoff): $L\\,\\dot i = V - R\\,i - K\\omega$. The term $K\\omega$ is the **back-EMF** — a spinning motor also acts as a generator opposing the supply.' },
        { id: '**Sisi mekanik** (Newton rotasi): $J\\,\\dot\\omega = K\\,i - b\\,\\omega - T_L$. Arus menghasilkan torsi $Ki$.', en: '**Mechanical side** (rotational Newton): $J\\,\\dot\\omega = K\\,i - b\\,\\omega - T_L$. Current produces torque $Ki$.' },
      ] },
      { t: 'math', tex: '\\frac{\\Omega(s)}{V(s)}=\\frac{K}{(Js+b)(Ls+R)+K^2},\\qquad \\frac{\\Theta(s)}{V(s)}=\\frac{1}{s}\\cdot\\frac{\\Omega(s)}{V(s)}' },
      { t: 'widget', name: 'motor', caption: { id: 'Respons loop terbuka terhadap step tegangan. Arus melonjak di awal (motor diam = tidak ada ggl balik), lalu turun saat motor berputar.', en: 'Open-loop response to a voltage step. The current spikes at first (a stopped motor has no back-EMF), then falls as the motor spins up.' } },
      { t: 'key', c: { id: 'Karena $\\Theta = \\Omega/s$, fungsi alih posisi memiliki **kutub di s = 0** (integrator). Akibatnya, kendali posisi tidak memerlukan aksi integral untuk menghapus galat terhadap setpoint step — topik yang akan kita buktikan di Level 3.', en: 'Because $\\Theta = \\Omega/s$, the position transfer function has a **pole at s = 0** (an integrator). As a result, position control needs no integral action to remove the error to a step setpoint — something we will prove in Level 3.' } },
      { t: 'warn', c: { id: 'Biasanya $L/R \\ll J/b_{eff}$ (dinamika listrik jauh lebih cepat). Banyak buku lalu mengabaikan $L$ sehingga model menjadi orde satu. Ini pendekatan yang baik — selama kendali Anda tidak secepat dinamika listriknya.', en: 'Usually $L/R \\ll J/b_{eff}$ (electrical dynamics are much faster). Many books then neglect $L$, making the model first order. That is a good approximation — as long as your control is not as fast as the electrical dynamics.' } },
      { t: 'trainer', plant: 'motor-speed', mission: 'm-speed-p', c: { id: 'Mulai misi pertama: kendalikan kecepatan motor dengan aksi P saja.', en: 'Start the first mission: control the motor speed with P action only.' } },
    ],
    quiz: [
      {
        q: { id: 'Mengapa arus motor melonjak saat start?', en: 'Why does the motor current spike at start-up?' },
        options: [{ id: 'Karena ggl balik masih nol', en: 'Because the back-EMF is still zero' }, { id: 'Karena induktansi besar', en: 'Because the inductance is large' }, { id: 'Karena gesekan', en: 'Because of friction' }],
        answer: 0,
        explain: { id: 'i = (V − Kω)/R; saat ω = 0, seluruh tegangan jatuh di R.', en: 'i = (V − Kω)/R; with ω = 0 the whole voltage drops across R.' },
      },
    ],
  },
  {
    id: 'l2-4',
    title: { id: 'Sistem fluida & termal, dan linearisasi', en: 'Fluid & thermal systems, and linearisation' },
    summary: { id: 'Tangki Torricelli itu nonlinear. Bagaimana tetap memakai teori linear? Linearisasi di titik kerja.', en: 'A Torricelli tank is nonlinear. How do we still use linear theory? Linearise around an operating point.' },
    minutes: 20,
    objectives: [
      { id: 'Menurunkan model tangki dan model termal dari neraca', en: 'Derive tank and thermal models from balances' },
      { id: 'Melinearisasi model nonlinear di titik kerja (deret Taylor)', en: 'Linearise a nonlinear model around an operating point (Taylor series)' },
      { id: 'Menilai kapan model linear masih akurat', en: 'Judge when the linear model is still accurate' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Neraca massa tangki: laju perubahan volume = debit masuk − debit keluar. Menurut **Torricelli**, debit keluar lewat lubang sebanding dengan akar ketinggian:', en: 'Tank mass balance: rate of change of volume = inflow − outflow. By **Torricelli**, the outflow through a hole is proportional to the square root of the height:' } },
      { t: 'math', tex: 'A\\,\\dot h = q_{in} - a\\sqrt{2gh}' },
      { t: 'p', c: { id: 'Akar kuadrat membuat persamaan **nonlinear**: Laplace tidak bisa langsung dipakai. Solusinya, kita perhatikan penyimpangan kecil $\\delta h$ di sekitar titik kerja $h_0$ dan memakai suku pertama deret Taylor:', en: 'The square root makes the equation **nonlinear**: Laplace cannot be applied directly. The fix: consider small deviations $\\delta h$ around an operating point $h_0$ and keep the first Taylor term:' } },
      { t: 'math', tex: 'a\\sqrt{2gh}\\;\\approx\\; a\\sqrt{2gh_0} + \\underbrace{\\frac{a\\sqrt{2g}}{2\\sqrt{h_0}}}_{1/R_h}\\,\\delta h\\;\\Longrightarrow\\;\\frac{\\delta H(s)}{\\delta Q_{in}(s)}=\\frac{R_h}{A R_h s + 1}' },
      { t: 'widget', name: 'tanklin', caption: { id: 'Perubahan kecil: model linear hampir sempurna. Perubahan besar: model linear meleset, terutama di level rendah.', en: 'Small changes: the linear model is nearly perfect. Large changes: it drifts, especially at low levels.' } },
      { t: 'key', c: { id: 'Konstanta waktu tangki $\\tau=AR_h = 2A\\sqrt{h_0}/(a\\sqrt{2g})$ **bergantung pada titik kerja**: tangki lebih “lamban” saat penuh. Pengendali yang ditala di level 20 cm bisa berperilaku berbeda di 90 cm — ini alasan teknik *gain scheduling* di industri.', en: 'The tank time constant $\\tau=AR_h = 2A\\sqrt{h_0}/(a\\sqrt{2g})$ **depends on the operating point**: the tank is more “sluggish” when full. A controller tuned at 20 cm can behave differently at 90 cm — the reason for *gain scheduling* in industry.' } },
      { t: 'h', c: { id: 'Sistem termal: oven dua kapasitas', en: 'Thermal system: a two-capacity oven' } },
      { t: 'math', tex: 'C_1\\dot T_h = P - \\frac{T_h-T}{R_1},\\qquad C_2\\dot T = \\frac{T_h-T}{R_1} - \\frac{T-T_a}{R_2}' },
      { t: 'p', c: { id: 'Dua penyimpan panas (elemen dan ruang oven) → orde dua dengan dua kutub real. Ditambah waktu tunda sensor $\\theta$, model praktisnya sering ditulis sebagai **FOPDT** (first-order plus dead time) yang dipakai luas pada penalaan PID industri:', en: 'Two heat stores (element and chamber) → second order with two real poles. Add the sensor dead time $\\theta$ and the practical model is often written as **FOPDT** (first-order plus dead time), widely used in industrial PID tuning:' } },
      { t: 'math', tex: 'G(s)\\approx\\frac{K\\,e^{-\\theta s}}{\\tau s+1}' },
      { t: 'trainer', plant: 'tank-level', mission: 'm-tank', c: { id: 'Misi “Isi tangki tanpa meluap” memperlihatkan efek nonlinearitas dan saturasi pompa.', en: 'The mission “Fill the tank without overflowing” shows nonlinearity and pump saturation.' } },
    ],
    quiz: [
      {
        q: { id: 'Mengapa linearisasi diperlukan?', en: 'Why is linearisation needed?' },
        options: [{ id: 'Agar alat analisis linear (Laplace, fungsi alih) bisa dipakai', en: 'So that linear analysis tools (Laplace, transfer functions) can be used' }, { id: 'Agar sistem menjadi stabil', en: 'To make the system stable' }, { id: 'Agar simulasi lebih cepat', en: 'To make simulations faster' }],
        answer: 0,
        explain: { id: 'Model linear berlaku di sekitar titik kerja dan membuka semua alat kendali klasik.', en: 'The linear model holds near the operating point and unlocks all classical tools.' },
      },
      {
        q: { id: 'Konstanta waktu tangki Torricelli saat level dinaikkan…', en: 'The Torricelli tank time constant as the level rises…' },
        options: [{ id: 'mengecil', en: 'shrinks' }, { id: 'membesar', en: 'grows' }, { id: 'tetap', en: 'stays the same' }],
        answer: 1,
        explain: { id: 'τ ∝ √h₀.', en: 'τ ∝ √h₀.' },
      },
    ],
  },
  {
    id: 'l2-5',
    title: { id: 'Aljabar diagram blok', en: 'Block diagram algebra' },
    summary: { id: 'Seri, paralel, umpan balik — tiga aturan untuk menyederhanakan sistem apa pun.', en: 'Series, parallel, feedback — three rules to simplify any system.' },
    minutes: 15,
    objectives: [
      { id: 'Menyederhanakan blok seri, paralel, dan umpan balik', en: 'Reduce series, parallel and feedback blocks' },
      { id: 'Menurunkan fungsi alih loop tertutup T(s)', en: 'Derive the closed-loop transfer function T(s)' },
      { id: 'Melihat bagaimana gain loop memindahkan kutub', en: 'See how the loop gain moves the poles' },
    ],
    blocks: [
      { t: 'table', head: [{ id: 'Susunan', en: 'Arrangement' }, { id: 'Hasil', en: 'Result' }], rows: [
        [{ id: 'Seri', en: 'Series' }, '$G_1 G_2$'],
        [{ id: 'Paralel', en: 'Parallel' }, '$G_1 + G_2$'],
        [{ id: 'Umpan balik negatif', en: 'Negative feedback' }, '$\\dfrac{G}{1+GH}$'],
      ] },
      { t: 'p', c: { id: 'Untuk loop standar dengan pengendali $C(s)$, plant $G(s)$, dan sensor ideal ($H=1$):', en: 'For the standard loop with controller $C(s)$, plant $G(s)$ and an ideal sensor ($H=1$):' } },
      { t: 'math', tex: 'T(s)=\\frac{Y(s)}{R(s)}=\\frac{C(s)G(s)}{1+C(s)G(s)},\\qquad S(s)=\\frac{E(s)}{R(s)}=\\frac{1}{1+C(s)G(s)}' },
      { t: 'p', c: { id: '$L(s)=C(s)G(s)$ disebut **fungsi alih loop terbuka** (loop gain). Persamaan $1+L(s)=0$ — **persamaan karakteristik** — menentukan kutub loop tertutup. Inilah alasan umpan balik bisa *memindahkan kutub*, bahkan menstabilkan plant yang tidak stabil.', en: '$L(s)=C(s)G(s)$ is the **open-loop transfer function** (loop gain). The equation $1+L(s)=0$ — the **characteristic equation** — sets the closed-loop poles. That is why feedback can *move poles*, even stabilise an unstable plant.' } },
      { t: 'widget', name: 'feedbackK', caption: { id: 'Plant $G(s)=\\dfrac{1}{s(s+2)}$ dengan pengendali P = K. Naikkan K: kutub bergerak dari sumbu real menjadi kompleks → respons makin cepat, tapi mulai berosilasi.', en: 'Plant $G(s)=\\dfrac{1}{s(s+2)}$ with a P controller K. Raise K: the poles move from the real axis to complex → faster response that starts to oscillate.' } },
      { t: 'key', c: { id: 'Jejak kutub loop tertutup saat K berubah dari 0 ke ∞ disebut **root locus** — salah satu alat desain terpenting (Level 4). Di E-Trainer, tab *Root locus* menggambarnya untuk pengendali PID Anda secara langsung.', en: 'The path of the closed-loop poles as K goes from 0 to ∞ is the **root locus** — one of the most important design tools (Level 4). In the E-Trainer, the *Root locus* tab draws it live for your PID controller.' } },
    ],
    quiz: [
      {
        q: { id: 'G = 4/(s+1) dengan umpan balik satu negatif. T(s) = …', en: 'G = 4/(s+1) with unity negative feedback. T(s) = …' },
        options: ['$\\dfrac{4}{s+5}$', '$\\dfrac{4}{s+1}$', '$\\dfrac{4}{s-3}$'],
        answer: 0,
        explain: { id: 'T = G/(1+G) = 4/(s+1+4) = 4/(s+5). Kutub pindah dari −1 ke −5: lebih cepat!', en: 'T = G/(1+G) = 4/(s+1+4) = 4/(s+5). The pole moved from −1 to −5: faster!' },
      },
    ],
  },
]
