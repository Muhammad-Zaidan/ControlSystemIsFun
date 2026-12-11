import type { Lesson } from '../types'

export const l0: Lesson[] = [
  {
    id: 'l0-1',
    title: { id: 'Apa itu sistem kendali?', en: 'What is a control system?' },
    summary: { id: 'Dari pancuran air hangat sampai autopilot: ide dasar "ukur, bandingkan, koreksi".', en: 'From a warm shower to autopilot: the core idea of "measure, compare, correct".' },
    minutes: 10,
    objectives: [
      { id: 'Menjelaskan tujuan sistem kendali dengan bahasa sehari-hari', en: 'Explain the purpose of a control system in everyday language' },
      { id: 'Mengenali setpoint, keluaran, dan galat dalam contoh nyata', en: 'Identify setpoint, output and error in real examples' },
      { id: 'Merasakan mengapa koreksi yang terlalu agresif menimbulkan osilasi', en: 'Feel why overly aggressive correction causes oscillation' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Setiap hari Anda sudah menjadi **pengendali** tanpa sadar. Saat mandi, Anda ingin air bersuhu nyaman — katakanlah 38 °C. Anda merasakan air (**mengukur**), membandingkannya dengan suhu yang diinginkan (**membandingkan**), lalu memutar keran (**mengoreksi**). Siklus ukur–bandingkan–koreksi inilah inti seluruh ilmu sistem kendali.', en: 'Every day you are already a **controller** without noticing. In the shower you want comfortable water — say 38 °C. You feel the water (**measure**), compare it with the temperature you want (**compare**), then turn the tap (**correct**). This measure–compare–correct cycle is the heart of all control engineering.' } },
      { t: 'key', c: { id: '**Sistem kendali** adalah susunan komponen yang membuat suatu besaran fisik (suhu, kecepatan, posisi, level…) mengikuti nilai yang diinginkan secara otomatis, walaupun ada gangguan.', en: 'A **control system** is an arrangement of components that makes a physical quantity (temperature, speed, position, level…) automatically follow a desired value, despite disturbances.' } },
      { t: 'h', c: { id: 'Tiga kata yang akan Anda dengar terus', en: 'Three words you will hear constantly' } },
      {
        t: 'table',
        head: [{ id: 'Istilah', en: 'Term' }, { id: 'Simbol', en: 'Symbol' }, { id: 'Pada pancuran', en: 'In the shower' }],
        rows: [
          [{ id: 'Setpoint (acuan)', en: 'Setpoint (reference)' }, '$r(t)$', { id: 'Suhu yang Anda inginkan, 38 °C', en: 'The temperature you want, 38 °C' }],
          [{ id: 'Keluaran (variabel proses)', en: 'Output (process variable)' }, '$y(t)$', { id: 'Suhu air yang sebenarnya', en: 'The actual water temperature' }],
          [{ id: 'Galat (error)', en: 'Error' }, '$e(t)=r(t)-y(t)$', { id: '“Masih kurang hangat 3 derajat”', en: '“Still 3 degrees too cold”' }],
          [{ id: 'Sinyal kendali', en: 'Control signal' }, '$u(t)$', { id: 'Seberapa jauh keran diputar', en: 'How far the tap is turned' }],
        ],
      },
      { t: 'h', c: { id: 'Coba sendiri: Anda adalah pengendalinya', en: 'Try it: you are the controller' } },
      { t: 'p', c: { id: 'Simulasi di bawah memodelkan pancuran dengan pipa panjang: perubahan keran baru terasa setelah beberapa detik (**waktu tunda**). “Kepekaan” adalah seberapa cepat Anda memutar keran untuk setiap derajat galat. Mulailah dengan nilai kecil, lalu naikkan.', en: 'The simulation below models a shower with a long pipe: a change of the tap is only felt after a few seconds (**dead time**). “Sensitivity” is how fast you turn the tap per degree of error. Start small, then increase it.' } },
      { t: 'widget', name: 'shower', caption: { id: 'Kepekaan rendah → lambat tapi tenang. Kepekaan tinggi → cepat, tetapi kalau pipanya panjang, suhu berayun panas–dingin.', en: 'Low sensitivity → slow but calm. High sensitivity → fast, but with a long pipe the temperature swings hot–cold.' } },
      { t: 'analogy', title: { id: 'Analogi', en: 'Analogy' }, c: { id: 'Pernahkah Anda kepanasan lalu memutar keran ke dingin terlalu jauh, kemudian kedinginan? Itulah **osilasi** — musuh utama perancang sistem kendali. Penyebabnya: Anda bereaksi terlalu keras terhadap informasi yang sudah “basi” karena waktu tunda.', en: 'Have you ever got scalded, turned the tap too far to cold, then frozen? That is **oscillation** — the arch-enemy of control designers. The cause: reacting too strongly to information that is already “stale” because of dead time.' } },
      { t: 'h', c: { id: 'Sistem kendali ada di mana-mana', en: 'Control systems are everywhere' } },
      {
        t: 'list',
        items: [
          { id: '**Rumah**: AC/termostat, setrika, kulkas, rice cooker, pompa air otomatis.', en: '**Home**: air conditioner/thermostat, iron, fridge, rice cooker, automatic water pump.' },
          { id: '**Transportasi**: cruise control, ABS, kendali stabilitas, autopilot pesawat, drone.', en: '**Transport**: cruise control, ABS, stability control, aircraft autopilot, drones.' },
          { id: '**Industri**: level tangki, suhu reaktor, tekanan boiler, kecepatan konveyor, robot lengan.', en: '**Industry**: tank level, reactor temperature, boiler pressure, conveyor speed, robot arms.' },
          { id: '**Tubuh manusia**: suhu tubuh, kadar gula darah, keseimbangan saat berdiri — semuanya umpan balik.', en: '**Human body**: body temperature, blood sugar, balance while standing — all feedback.' },
        ],
      },
      { t: 'trainer', plant: 'motor-speed', c: { id: 'Lihat sistem kendali nyata bekerja: motor DC yang menjaga kecepatannya walau diberi beban.', en: 'See a real control system at work: a DC motor holding its speed under load.' } },
    ],
    quiz: [
      {
        q: { id: 'Pada AC ruangan, manakah setpoint?', en: 'In a room air conditioner, which is the setpoint?' },
        options: [{ id: 'Suhu ruangan saat ini', en: 'The current room temperature' }, { id: 'Suhu yang Anda pilih di remote', en: 'The temperature you choose on the remote' }, { id: 'Daya kompresor', en: 'The compressor power' }],
        answer: 1,
        explain: { id: 'Setpoint adalah nilai yang diinginkan. Suhu ruangan adalah keluaran y, dan daya kompresor adalah sinyal kendali u.', en: 'The setpoint is the desired value. Room temperature is the output y, compressor power is the control signal u.' },
      },
      {
        q: { id: 'Jika r = 38 °C dan y = 41 °C, berapa galatnya?', en: 'If r = 38 °C and y = 41 °C, what is the error?' },
        options: ['+3 °C', '−3 °C', '79 °C'],
        answer: 1,
        explain: { id: 'e = r − y = 38 − 41 = −3 °C. Galat negatif berarti keluaran terlalu tinggi.', en: 'e = r − y = 38 − 41 = −3 °C. A negative error means the output is too high.' },
      },
      {
        q: { id: 'Apa penyebab utama suhu berayun di simulasi pancuran?', en: 'What mainly causes the temperature to swing in the shower simulation?' },
        options: [{ id: 'Air terlalu panas', en: 'The water is too hot' }, { id: 'Koreksi agresif dikombinasikan dengan waktu tunda', en: 'Aggressive correction combined with dead time' }, { id: 'Keran rusak', en: 'A broken tap' }],
        answer: 1,
        explain: { id: 'Waktu tunda membuat informasi terlambat; reaksi kuat terhadap informasi terlambat menyebabkan koreksi berlebihan → osilasi.', en: 'Dead time delays the information; strong reactions to late information overcorrect → oscillation.' },
      },
    ],
  },
  {
    id: 'l0-2',
    title: { id: 'Loop terbuka vs loop tertutup', en: 'Open loop vs closed loop' },
    summary: { id: 'Mengapa “mengukur hasil” mengubah segalanya: kebal gangguan dan perubahan plant.', en: 'Why “measuring the result” changes everything: robustness to disturbances and plant changes.' },
    minutes: 12,
    objectives: [
      { id: 'Membedakan sistem loop terbuka dan loop tertutup', en: 'Distinguish open-loop and closed-loop systems' },
      { id: 'Menjelaskan keunggulan umpan balik terhadap gangguan', en: 'Explain the advantage of feedback against disturbances' },
      { id: 'Menyebut kelemahan umpan balik (biaya sensor, potensi tidak stabil)', en: 'Name the drawbacks of feedback (sensor cost, possible instability)' },
    ],
    blocks: [
      { t: 'p', c: { id: '**Loop terbuka** (open loop) memberi perintah tanpa pernah memeriksa hasilnya. Pemanggang roti bekerja begitu: Anda pilih “3 menit”, ia memanaskan 3 menit — entah rotinya tebal, dingin dari kulkas, atau tegangan listrik turun.', en: '**Open loop** gives a command without ever checking the result. A toaster works like that: you pick “3 minutes”, it heats for 3 minutes — whether the bread is thick, cold from the fridge, or the mains voltage dropped.' } },
      { t: 'p', c: { id: '**Loop tertutup** (closed loop, *feedback*) mengukur keluaran dan memakai galatnya untuk menghitung perintah berikutnya. AC dengan termostat bekerja begitu: bila ruangan masih panas, kompresor terus bekerja.', en: '**Closed loop** (*feedback*) measures the output and uses the error to compute the next command. An air conditioner with a thermostat works like that: while the room is still hot, the compressor keeps working.' } },
      { t: 'widget', name: 'loop', props: { mode: 'compare' }, caption: { id: 'Perbedaan satu-satunya: jalur umpan balik dari sensor kembali ke titik penjumlah.', en: 'The only difference: the feedback path from the sensor back to the summing junction.' } },
      { t: 'h', c: { id: 'Eksperimen: mobil menghadapi tanjakan', en: 'Experiment: a car meets a hill' } },
      { t: 'p', c: { id: 'Dua mobil melaju 80 km/jam. Mobil A menahan pedal gas di posisi tetap (loop terbuka). Mobil B memakai cruise control yang mengukur kecepatan (loop tertutup). Di detik ke-10 jalan menanjak. Ubah kemiringan tanjakan dan kepekaan cruise control.', en: 'Two cars travel at 80 km/h. Car A holds the throttle fixed (open loop). Car B uses cruise control that measures speed (closed loop). At second 10 the road climbs. Change the slope and the cruise-control gain.' } },
      { t: 'widget', name: 'cruise' },
      { t: 'key', c: { id: 'Umpan balik membuat sistem **kebal terhadap gangguan** dan **tidak bergantung pada model yang sempurna**. Harga yang dibayar: perlu sensor, dan desain yang buruk bisa membuat sistem **tidak stabil**.', en: 'Feedback makes a system **robust to disturbances** and **independent of a perfect model**. The price: a sensor is needed, and a bad design can make the system **unstable**.' } },
      {
        t: 'table',
        head: ['', { id: 'Loop terbuka', en: 'Open loop' }, { id: 'Loop tertutup', en: 'Closed loop' }],
        rows: [
          [{ id: 'Sensor keluaran', en: 'Output sensor' }, { id: 'Tidak perlu', en: 'Not needed' }, { id: 'Perlu', en: 'Required' }],
          [{ id: 'Terhadap gangguan', en: 'Against disturbances' }, { id: 'Tidak mengoreksi', en: 'No correction' }, { id: 'Mengoreksi otomatis', en: 'Corrects automatically' }],
          [{ id: 'Jika plant berubah', en: 'If the plant changes' }, { id: 'Hasil meleset', en: 'Result drifts' }, { id: 'Tetap mendekati target', en: 'Stays near the target' }],
          [{ id: 'Risiko ketidakstabilan', en: 'Instability risk' }, { id: 'Tidak ada (jika plant stabil)', en: 'None (if the plant is stable)' }, { id: 'Ada — harus dirancang', en: 'Present — must be designed' }],
          [{ id: 'Contoh', en: 'Examples' }, { id: 'Pemanggang roti, lampu lalu lintas berwaktu, mesin cuci sederhana', en: 'Toaster, timed traffic lights, simple washing machine' }, { id: 'AC, cruise control, autopilot', en: 'AC, cruise control, autopilot' }],
        ],
      },
      { t: 'trainer', plant: 'tank-level', c: { id: 'Di E-Trainer, pilih mode **Manual** (loop terbuka) lalu tambahkan kebocoran: level turun dan tidak kembali. Ganti ke **PID**: level pulih sendiri.', en: 'In the E-Trainer choose **Manual** (open loop) and add a leak: the level drops and stays down. Switch to **PID**: the level recovers by itself.' } },
    ],
    quiz: [
      {
        q: { id: 'Lampu lalu lintas yang berganti setiap 60 detik tanpa sensor kendaraan adalah…', en: 'A traffic light changing every 60 seconds without vehicle sensors is…' },
        options: [{ id: 'Loop terbuka', en: 'Open loop' }, { id: 'Loop tertutup', en: 'Closed loop' }],
        answer: 0,
        explain: { id: 'Tidak ada pengukuran keluaran (kepadatan lalu lintas) yang dipakai untuk mengubah perintah.', en: 'No measurement of the output (traffic density) is used to change the command.' },
      },
      {
        q: { id: 'Pada eksperimen tanjakan, mengapa mobil B kembali ke 80 km/jam?', en: 'In the hill experiment, why does car B return to 80 km/h?' },
        options: [{ id: 'Mesinnya lebih kuat', en: 'Its engine is stronger' }, { id: 'Ia mengukur kecepatan dan menambah gas saat galat muncul', en: 'It measures speed and adds throttle when an error appears' }, { id: 'Tanjakannya lebih landai', en: 'Its hill is gentler' }],
        answer: 1,
        explain: { id: 'Galat (kecepatan turun) langsung diubah menjadi tambahan bukaan gas.', en: 'The error (speed drop) is immediately turned into extra throttle.' },
      },
    ],
  },
  {
    id: 'l0-3',
    title: { id: 'Anatomi loop kendali', en: 'Anatomy of a control loop' },
    summary: { id: 'Pengendali, aktuator, plant, sensor, gangguan — dan bahasa diagram blok.', en: 'Controller, actuator, plant, sensor, disturbance — and the language of block diagrams.' },
    minutes: 10,
    objectives: [
      { id: 'Menyebut fungsi tiap blok pada loop umpan balik standar', en: 'Name the role of each block in the standard feedback loop' },
      { id: 'Memetakan sistem nyata ke diagram blok', en: 'Map a real system onto a block diagram' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Hampir semua sistem kendali — dari rice cooker sampai pembangkit listrik — dapat digambar dengan diagram blok yang sama. Klik setiap blok untuk melihat perannya dan contohnya.', en: 'Almost every control system — from a rice cooker to a power plant — can be drawn with the same block diagram. Click each block to see its role and examples.' } },
      { t: 'widget', name: 'loop', props: { mode: 'explore' } },
      { t: 'h', c: { id: 'Aturan membaca diagram blok', en: 'Rules for reading block diagrams' } },
      {
        t: 'list',
        items: [
          { id: '**Panah** membawa sinyal (bilangan yang berubah terhadap waktu), bukan energi atau materi.', en: '**Arrows** carry signals (numbers changing over time), not energy or material.' },
          { id: '**Kotak** mengubah sinyal masukan menjadi sinyal keluaran sesuai dinamikanya.', en: '**Boxes** transform an input signal into an output signal according to their dynamics.' },
          { id: '**Lingkaran penjumlah** (Σ) menjumlahkan/mengurangkan sinyal sesuai tanda + dan −.', en: 'The **summing junction** (Σ) adds/subtracts signals according to the + and − signs.' },
          { id: 'Tanda **−** pada umpan balik itulah yang membuat koreksi selalu melawan galat: **umpan balik negatif**.', en: 'The **−** sign on the feedback path is what makes the correction always oppose the error: **negative feedback**.' },
        ],
      },
      { t: 'warn', c: { id: 'Umpan balik **positif** (tanda +) memperkuat galat: mikrofon yang terlalu dekat dengan pengeras suara menghasilkan dengungan keras. Dalam kendali, umpan balik positif yang tidak disengaja hampir selalu berarti bencana.', en: '**Positive** feedback (a + sign) amplifies the error: a microphone too close to its loudspeaker produces a loud howl. In control, unintended positive feedback almost always means disaster.' } },
      { t: 'example', title: { id: 'Contoh: memetakan rice cooker', en: 'Example: mapping a rice cooker' }, steps: [
        { id: '**Setpoint**: suhu “matang” ≈ 100 °C (lalu mode hangat ≈ 70 °C).', en: '**Setpoint**: “cooked” temperature ≈ 100 °C (then keep-warm ≈ 70 °C).' },
        { id: '**Sensor**: termostat bimetal/magnet di dasar panci.', en: '**Sensor**: bimetal/magnetic thermostat at the bottom of the pot.' },
        { id: '**Pengendali**: logika on-off — jika suhu < setpoint, pemanas ON.', en: '**Controller**: on-off logic — if temperature < setpoint, heater ON.' },
        { id: '**Aktuator**: elemen pemanas listrik.', en: '**Actuator**: electric heating element.' },
        { id: '**Plant**: panci berisi air dan beras.', en: '**Plant**: the pot with water and rice.' },
        { id: '**Gangguan**: tutup dibuka, jumlah beras berbeda.', en: '**Disturbance**: lid opened, different rice amount.' },
      ] },
    ],
    quiz: [
      {
        q: { id: 'Pada drone yang menjaga ketinggian, motor dan baling-baling adalah…', en: 'In a drone holding altitude, the motors and propellers are the…' },
        options: [{ id: 'Sensor', en: 'Sensor' }, { id: 'Aktuator', en: 'Actuator' }, { id: 'Pengendali', en: 'Controller' }],
        answer: 1,
        explain: { id: 'Aktuator mengubah sinyal kendali menjadi aksi fisik (gaya angkat).', en: 'The actuator turns the control signal into a physical action (lift).' },
      },
      {
        q: { id: 'Fungsi tanda “−” pada titik penjumlah umpan balik adalah…', en: 'The role of the “−” sign at the feedback summing junction is…' },
        options: [{ id: 'Membuat koreksi melawan galat', en: 'To make the correction oppose the error' }, { id: 'Membalik satuan', en: 'To invert units' }, { id: 'Menghilangkan derau', en: 'To remove noise' }],
        answer: 0,
        explain: { id: 'e = r − y: jika y terlalu besar, e negatif sehingga pengendali menurunkan u.', en: 'e = r − y: if y is too big, e is negative so the controller lowers u.' },
      },
    ],
  },
  {
    id: 'l0-4',
    title: { id: 'Kendali on-off dan histeresis', en: 'On-off control and hysteresis' },
    summary: { id: 'Pengendali paling sederhana di dunia, dan mengapa ia selalu berosilasi.', en: 'The world’s simplest controller, and why it always oscillates.' },
    minutes: 10,
    objectives: [
      { id: 'Menjelaskan cara kerja kendali on-off (bang-bang)', en: 'Explain how on-off (bang-bang) control works' },
      { id: 'Menjelaskan peran histeresis dan trade-off-nya', en: 'Explain the role of hysteresis and its trade-off' },
    ],
    blocks: [
      { t: 'p', c: { id: 'Kendali **on-off** hanya punya dua keadaan aktuator: penuh atau mati. Aturannya sederhana:', en: '**On-off** control has only two actuator states: full or off. The rule is simple:' } },
      { t: 'math', tex: 'u(t)=\\begin{cases}u_{\\max}, & e(t) > +h/2\\\\ u_{\\min}, & e(t) < -h/2\\\\ \\text{tetap / unchanged}, & |e(t)| \\le h/2\\end{cases}' },
      { t: 'p', c: { id: 'Tanpa histeresis ($h=0$), relai akan berkedip ON-OFF ratusan kali per detik di sekitar setpoint (*chattering*) dan cepat rusak. Pita histeresis $h$ membuatnya menunggu sampai galat cukup besar sebelum berganti keadaan.', en: 'Without hysteresis ($h=0$) the relay would flicker ON-OFF hundreds of times a second around the setpoint (*chattering*) and wear out quickly. The hysteresis band $h$ makes it wait until the error is large enough before switching.' } },
      { t: 'widget', name: 'onoff', caption: { id: 'Perhatikan: osilasi tidak pernah hilang. Histeresis lebar → amplitudo besar tapi relai jarang berganti.', en: 'Notice: the oscillation never disappears. Wide hysteresis → larger amplitude but fewer relay switches.' } },
      { t: 'key', c: { id: 'On-off murah dan tangguh — dipakai di setrika, kulkas, pompa air. Tetapi keluaran **selalu berosilasi** di sekitar setpoint. Untuk ketelitian tinggi diperlukan pengendali kontinu seperti **PID** (Level 6).', en: 'On-off is cheap and robust — used in irons, fridges, water pumps. But the output **always oscillates** around the setpoint. High precision needs a continuous controller such as **PID** (Level 6).' } },
      { t: 'code', lang: 'c', caption: { id: 'Implementasi on-off dengan histeresis di mikrokontroler', en: 'On-off with hysteresis on a microcontroller' }, code: `const float SP = 60.0;   // setpoint, °C\nconst float H  = 2.0;    // hysteresis band, °C\nbool heater = false;\n\nvoid loop() {\n  float T = readTemperature();\n  if (T < SP - H/2) heater = true;\n  else if (T > SP + H/2) heater = false;\n  digitalWrite(RELAY_PIN, heater);   // inside the band: keep state\n  delay(100);\n}` },
      { t: 'trainer', plant: 'oven', c: { id: 'Coba mode **On-Off** pada oven: lihat bagaimana waktu tunda sensor memperbesar ayunan suhu.', en: 'Try **On-Off** mode on the oven: see how the sensor dead time enlarges the temperature swing.' } },
    ],
    quiz: [
      {
        q: { id: 'Apa akibat histeresis yang diperlebar?', en: 'What happens if the hysteresis band is widened?' },
        options: [{ id: 'Osilasi lebih kecil dan relai lebih sering berganti', en: 'Smaller oscillation and more relay switching' }, { id: 'Osilasi lebih besar tetapi relai lebih jarang berganti', en: 'Larger oscillation but less relay switching' }, { id: 'Osilasi hilang', en: 'Oscillation disappears' }],
        answer: 1,
        explain: { id: 'Itulah trade-off utama kendali on-off: presisi vs umur aktuator.', en: 'That is the main trade-off of on-off control: precision vs actuator life.' },
      },
    ],
  },
  {
    id: 'l0-5',
    title: { id: 'Tujuan desain: stabil, cepat, tepat, hemat', en: 'Design goals: stable, fast, accurate, frugal' },
    summary: { id: 'Empat kriteria yang menjadi “rapor” setiap sistem kendali — dan mengapa saling tarik-menarik.', en: 'Four criteria that form every control system’s “report card” — and why they pull against each other.' },
    minutes: 8,
    objectives: [
      { id: 'Menyebut empat tujuan desain kendali', en: 'List the four control design goals' },
      { id: 'Memberi contoh trade-off antar tujuan', en: 'Give examples of trade-offs between them' },
    ],
    blocks: [
      { t: 'list', ordered: true, items: [
        { id: '**Stabil** — keluaran tidak meledak atau berosilasi tanpa henti. Ini syarat mutlak.', en: '**Stable** — the output does not blow up or oscillate forever. This is mandatory.' },
        { id: '**Cepat** — mencapai target dalam waktu singkat (waktu naik, waktu tunak).', en: '**Fast** — reaches the target quickly (rise time, settling time).' },
        { id: '**Tepat** — galat akhir kecil, overshoot terbatas, gangguan ditolak.', en: '**Accurate** — small final error, limited overshoot, disturbances rejected.' },
        { id: '**Hemat & tangguh** — tidak memaksa aktuator berlebihan, tetap baik walau plant berubah dan sensor berderau.', en: '**Frugal & robust** — does not overdrive the actuator, still works when the plant changes and sensors are noisy.' },
      ] },
      { t: 'p', c: { id: 'Tujuan-tujuan ini **saling tarik-menarik**. Ingin lebih cepat? Naikkan penguatan — tetapi overshoot bertambah, aktuator jenuh, derau diperkuat, dan margin kestabilan menyusut. Seni desain kendali adalah mencari kompromi terbaik.', en: 'These goals **pull against each other**. Want it faster? Raise the gain — but overshoot grows, the actuator saturates, noise is amplified and the stability margin shrinks. The art of control design is finding the best compromise.' } },
      { t: 'widget', name: 'shower', props: { compact: true }, caption: { id: 'Ulangi eksperimen pancuran sambil memperhatikan keempat kriteria.', en: 'Repeat the shower experiment while watching all four criteria.' } },
      { t: 'key', c: { id: 'Sepanjang kursus ini, setiap metode (PID, root locus, Bode, LQR, MPC) pada dasarnya adalah cara sistematis untuk menyeimbangkan keempat tujuan tersebut.', en: 'Throughout this course, every method (PID, root locus, Bode, LQR, MPC) is essentially a systematic way to balance these four goals.' } },
      { t: 'trainer', plant: 'motor-position', mission: 'm-pos-pd', c: { id: 'Misi “Berhenti tepat tanpa berayun” memaksa Anda menyeimbangkan kecepatan, overshoot, dan batas tegangan.', en: 'The mission “Stop exactly, no swinging” forces you to balance speed, overshoot and the voltage limit.' } },
    ],
    quiz: [
      {
        q: { id: 'Menaikkan penguatan pengendali biasanya…', en: 'Raising the controller gain usually…' },
        options: [{ id: 'Membuat respons lebih cepat tetapi mengurangi margin kestabilan', en: 'Makes the response faster but reduces the stability margin' }, { id: 'Selalu memperbaiki semua kriteria', en: 'Always improves every criterion' }, { id: 'Tidak berpengaruh', en: 'Has no effect' }],
        answer: 0,
        explain: { id: 'Itulah trade-off paling mendasar dalam kendali umpan balik.', en: 'That is the most fundamental trade-off in feedback control.' },
      },
    ],
  },
]
