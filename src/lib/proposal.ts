// F10: the curriculum change proposal as a PDF. English only, because jsPDF cannot shape Bangla text.
import type { Course, Institution, Program, Recommendation, Skill } from './types'
import { POS } from './types'
import { checkCredits, withoutOutcome } from './rules'

export const exportable = (r: Recommendation) => r.status === 'Approved' || r.status === 'Overridden' || r.status === 'Exported'

/** The PDF fonts have no Bangla letters, so Bangla text is pointed to instead of printed as broken symbols. */
const pdfText = (s: string, id: string) => (/[^\u0000-\u00ff\u2013\u2014\u2018-\u201d]/.test(s) ? `[Written in Bangla. See ${id} in estudios.]` : s)

export function coursesAfter(courses: Course[], recs: Recommendation[]): Course[] {
  return recs.reduce((list, r) => (r.change.kind === 'replace_outcome' && r.change.replaced_co && !r.edited_proposal
    ? withoutOutcome(list, r.change.replaced_co, { co_id: `${r.change.replaced_co}*`, text: r.proposal, skill_ids: [r.skill_id], po_ids: ['PO5'] }) : list), courses)
}
export function poTable(courses: Course[]) {
  return POS.map((po) => ({ po, courses: courses.filter((c) => c.kind === 'required' && c.outcomes.some((o) => o.po_ids.includes(po))).map((c) => c.code) }))
}
export interface ProposalInput { program: Program; institution: Institution; courses: Course[]; recs: Recommendation[]; skills: Map<string, Skill>; by: string }
export async function proposalPdf(i: ProposalInput): Promise<{ blob: Blob; name: string }> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const brand: [number, number, number] = [101, 19, 42]
  const width = doc.internal.pageSize.getWidth()
  const last = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  const heading = (s: string, y: number) => { doc.setFont('times', 'bold').setFontSize(14).setTextColor(...brand).text(s, 40, y); doc.setTextColor(38, 10, 16).setFont('helvetica', 'normal').setFontSize(10) }
  doc.setFont('times', 'bold').setFontSize(22).setTextColor(...brand).text('Curriculum change proposal', 40, 56)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(38, 10, 16)
  doc.text([`${i.program.name}, ${i.institution.name}`, `Prepared by ${i.by} on ${new Date().toLocaleDateString('en-GB')}`, 'Draft for the academic council. No syllabus has been changed (R7). All data is synthetic demo data.'], 40, 76)
  heading('1. Changes for approval', 130)
  autoTable(doc, {
    startY: 140, theme: 'grid', headStyles: { fillColor: brand }, styles: { fontSize: 8.5, cellPadding: 5 }, columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 78 }, 3: { cellWidth: 130 }, 4: { cellWidth: 44 }, 5: { cellWidth: 82 } },
    head: [['#', 'Skill', 'Change', 'Evidence', 'Credits', 'Decision']],
    body: i.recs.map((r, n) => [String(n + 1), i.skills.get(r.skill_id)?.name_en ?? r.skill_id, pdfText(r.edited_proposal ?? r.proposal, r.id),
      `Demand index ${r.demand}, coverage ${r.coverage}, gap score ${r.gap_score}. ${r.supporting_ads} ads, for example ${r.evidence.filter((e) => e.startsWith('AD')).slice(0, 3).join(', ')}.`, r.credit_impact ? `+${r.credit_impact}` : '0',
      `${r.history.some((h) => h.to === 'Overridden') ? 'Changed' : 'Approved'} by ${r.decided_by ?? i.by}${r.reason ? `. Reason: ${pdfText(r.reason, r.id)}` : ''}`]),
  })
  const delta = i.recs.reduce((s, r) => s + r.credit_impact, 0)
  const c = checkCredits(i.program, delta)
  let y = last() + 30
  if (y > 700) { doc.addPage(); y = 50 }
  heading('2. Credit impact (R6)', y)
  doc.text(`Credits now ${i.program.credits_total}, change ${delta >= 0 ? '+' : ''}${delta}, total ${c.total}. Allowed range ${i.program.credits_min} to ${i.program.credits_max}. ${c.ok ? 'Within the range.' : 'OUTSIDE THE RANGE.'}`, 40, y + 18, { maxWidth: width - 80 })
  y += 50
  if (y > 640) { doc.addPage(); y = 50 }
  heading('3. Program Outcome coverage after the changes (R5)', y)
  const po = poTable(coursesAfter(i.courses, i.recs))
  autoTable(doc, { startY: y + 10, theme: 'grid', headStyles: { fillColor: brand }, styles: { fontSize: 8.5, cellPadding: 3.5 }, head: [['Outcome', 'Required courses', 'Status']], body: po.map((p) => [p.po, p.courses.join(', ') || 'none', p.courses.length ? 'Covered' : 'MISSING']) })
  y = last() + 40
  if (y > 760) { doc.addPage(); y = 70 }
  doc.text('Head of department: ______________________        Academic council: ______________________', 40, y)
  doc.setProperties({ title: 'Curriculum change proposal', subject: i.program.name, creator: 'estudios demo' })
  return { blob: doc.output('blob'), name: `estudios-proposal-${i.program.slug}.pdf` }
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
