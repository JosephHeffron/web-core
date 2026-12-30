// Set E2E_PORT to test two sites at once.
const first = Number(process.env.E2E_PORT ?? 4380)
export const receiverPort = first + 2
/** The site with its forms connected to a receiver inside the tests. */
export const connected = `http://localhost:${first}`
/** The same site with nothing connected. */
export const unconnected = `http://localhost:${first + 1}`
