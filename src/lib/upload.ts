export const MAX_BYTES = 5 * 1024 * 1024
export type UploadError = 'type' | 'size' | 'read'
export function checkFile(f: { name: string; size: number }): UploadError | null {
  if (!/\.(pdf|txt)$/i.test(f.name)) return 'type'
  return f.size > MAX_BYTES ? 'size' : null
}
export async function readFileText(file: File): Promise<string> {
  if (/\.txt$/i.test(file.name)) return (await file.text()).trim()
  const [pdf, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  for (let i = 1; i <= Math.min(doc.numPages, 5); i++) pages.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => ('str' in x ? x.str : '')).join(' '))
  return pages.join('\n').trim()
}
