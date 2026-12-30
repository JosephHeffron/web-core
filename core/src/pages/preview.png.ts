import { png, previewCard } from '../lib/artwork.ts'

export const GET = async () => png(await previewCard())
