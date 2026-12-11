import { useLang } from '../i18n'

const books: { a: string; t: string; p: string; note: { id: string; en: string } }[] = [
  { a: 'K. Ogata', t: 'Modern Control Engineering, 5th ed.', p: 'Pearson, 2010', note: { id: 'Rujukan utama L1–L6: Laplace, respons waktu, root locus, respons frekuensi, PID.', en: 'Main reference for L1–L6: Laplace, time response, root locus, frequency response, PID.' } },
  { a: 'N. S. Nise', t: 'Control Systems Engineering, 8th ed.', p: 'Wiley, 2019', note: { id: 'Pemodelan fisik, diagram blok, galat tunak; banyak contoh terapan.', en: 'Physical modelling, block diagrams, steady-state error; many applied examples.' } },
  { a: 'G. F. Franklin, J. D. Powell, A. Emami-Naeini', t: 'Feedback Control of Dynamic Systems, 8th ed.', p: 'Pearson, 2019', note: { id: 'Desain loop, kompensator, ruang keadaan, kendali digital.', en: 'Loop design, compensators, state space, digital control.' } },
  { a: 'K. J. Åström, R. M. Murray', t: 'Feedback Systems: An Introduction for Scientists and Engineers, 2nd ed.', p: 'Princeton University Press, 2021', note: { id: 'Intuisi umpan balik (L0) dan sudut pandang modern; tersedia gratis dari penulis.', en: 'Feedback intuition (L0) and a modern viewpoint; freely available from the authors.' } },
  { a: 'K. J. Åström, T. Hägglund', t: 'Advanced PID Control', p: 'ISA, 2006', note: { id: 'Anti-windup, filter turunan, penalaan PID industri.', en: 'Anti-windup, derivative filtering, industrial PID tuning.' } },
  { a: 'G. F. Franklin, J. D. Powell, M. L. Workman', t: 'Digital Control of Dynamic Systems, 3rd ed.', p: 'Addison-Wesley, 1998', note: { id: 'Pencuplikan, ZOH, implementasi pada mikrokontroler (L7).', en: 'Sampling, ZOH, microcontroller implementation (L7).' } },
  { a: 'B. D. O. Anderson, J. B. Moore', t: 'Optimal Control: Linear Quadratic Methods', p: 'Dover, 2007', note: { id: 'LQR, Riccati, LQG (L9).', en: 'LQR, Riccati, LQG (L9).' } },
  { a: 'S. Skogestad, I. Postlethwaite', t: 'Multivariable Feedback Control: Analysis and Design, 2nd ed.', p: 'Wiley, 2005', note: { id: 'MIMO, robustness, H∞ (L9–L11).', en: 'MIMO, robustness, H∞ (L9–L11).' } },
  { a: 'J. B. Rawlings, D. Q. Mayne, M. M. Diehl', t: 'Model Predictive Control: Theory, Computation, and Design, 2nd ed.', p: 'Nob Hill, 2017', note: { id: 'MPC dan pemrograman kuadratik (L11).', en: 'MPC and quadratic programming (L11).' } },
  { a: 'D. E. Seborg, T. F. Edgar, D. A. Mellichamp, F. J. Doyle', t: 'Process Dynamics and Control, 4th ed.', p: 'Wiley, 2016', note: { id: 'Kendali proses industri: cascade, feedforward, rasio (L10).', en: 'Industrial process control: cascade, feedforward, ratio (L10).' } },
  { a: 'IEC', t: 'IEC 61131-3: Programmable controllers — Part 3: Programming languages, 3rd ed.', p: 'IEC, 2013', note: { id: 'Standar bahasa PLC (Ladder, ST, FBD) yang dipakai pada contoh kode.', en: 'The PLC language standard (Ladder, ST, FBD) used in the code examples.' } },
]

export default function References() {
  const { t } = useLang()
  return (
    <div className="container">
      <header className="page-head">
        <div className="eyebrow">{t({ id: 'Referensi', en: 'References' })}</div>
        <h1>{t({ id: 'Pustaka rujukan', en: 'Bibliography' })}</h1>
        <p>
          {t({
            id: 'Materi KendaliLab disusun mengikuti buku teks kendali standar internasional. Notasi dan konvensi tanda (misalnya umpan balik negatif, fungsi alih monik) mengikuti Ogata dan Franklin–Powell.',
            en: 'KendaliLab follows the standard international control textbooks. Notation and sign conventions (negative feedback, monic transfer functions) follow Ogata and Franklin–Powell.',
          })}
        </p>
      </header>
      <ol className="refs">
        {books.map((b) => (
          <li key={b.t} className="card">
            {b.a}. <i>{b.t}</i>. {b.p}.<small>{t(b.note)}</small>
          </li>
        ))}
      </ol>
      <div style={{ height: 40 }} />
    </div>
  )
}
