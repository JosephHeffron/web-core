import { icon, png } from '../lib/artwork.ts'

export const GET = async () => png(await icon(180))
