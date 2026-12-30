// The facts about the event. `sample` is for the launch check: delete it once they are yours.
export const event = {
  sample: true,
  starts: '2027-06-12T09:00:00-04:00',
  ends: '2027-06-12T18:00:00-04:00',
  timeZone: 'America/New_York',
  venue: {
    name: 'The Old Foundry',
    street: '40 Canal Road',
    city: 'Northfield',
    region: 'OH',
    postalCode: '45000',
    country: 'US',
    travel: 'Ten minutes on foot from the station. There is no parking at the door.',
    access: 'Step-free entrance on Canal Road, and an accessible toilet on the same floor.',
  },
}

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleString('en-US', { timeZone: event.timeZone, ...options })

const day = (date: string) => format(date, { dateStyle: 'full' })
/** "Saturday, June 12, 2027", or both days when it runs longer than one. */
export const dates =
  day(event.starts) === day(event.ends)
    ? day(event.starts)
    : `${day(event.starts)} to ${day(event.ends)}`
export const hours = `${format(event.starts, { timeStyle: 'short' })} to ${format(event.ends, { timeStyle: 'short' })}`

const { name, street, city, region, postalCode, country } = event.venue
export const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([name, street, city, region, postalCode].join(', '))}`

export const eventSchema = (title: string, description: string) => ({
  '@type': 'Event',
  name: title,
  description,
  startDate: event.starts,
  endDate: event.ends,
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  eventStatus: 'https://schema.org/EventScheduled',
  location: {
    '@type': 'Place',
    name,
    address: {
      '@type': 'PostalAddress',
      streetAddress: street,
      addressLocality: city,
      addressRegion: region,
      postalCode,
      addressCountry: country,
    },
  },
})
