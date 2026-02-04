import Fuse, { IFuseOptions } from 'fuse.js'
import { Guest, GuestSearchResult } from '@/types'
import { normalizeName } from './name-parser'

const fuseOptions: IFuseOptions<Guest> = {
  keys: [
    { name: 'fullName', weight: 2 },
    { name: 'lastName', weight: 1 },
    { name: 'firstName', weight: 0.5 },
  ],
  threshold: 0.3,
  ignoreLocation: true,
  useExtendedSearch: true,
  includeScore: true,
}

export function searchGuests(
  guests: Guest[],
  query: string
): GuestSearchResult[] {
  if (!query.trim()) return []

  const normalizedQuery = normalizeName(query.trim())

  // First, check for exact matches
  const exactMatches = guests.filter((guest) => {
    const normalizedFullName = normalizeName(guest.fullName)
    const normalizedLastName = normalizeName(guest.lastName)
    return (
      normalizedFullName.toLowerCase() === normalizedQuery.toLowerCase() ||
      normalizedLastName.toLowerCase() === normalizedQuery.toLowerCase()
    )
  })

  if (exactMatches.length > 0) {
    return exactMatches.map((guest) => ({
      guest,
      score: 0,
      matchType: 'exact' as const,
    }))
  }

  // Use Fuse.js for fuzzy search
  const fuse = new Fuse(guests, fuseOptions)
  const results = fuse.search(normalizedQuery)

  if (results.length > 0) {
    return results.slice(0, 10).map((result) => ({
      guest: result.item,
      score: result.score || 0,
      matchType: 'fuzzy' as const,
    }))
  }

  // Last name fallback
  const lastNameMatches = guests.filter((guest) => {
    const normalizedLastName = normalizeName(guest.lastName).toLowerCase()
    return normalizedLastName.includes(normalizedQuery.toLowerCase())
  })

  return lastNameMatches.slice(0, 10).map((guest) => ({
    guest,
    score: 0.5,
    matchType: 'lastName' as const,
  }))
}

export function createSearchSuggestions(
  guests: Guest[],
  query: string,
  limit: number = 5
): string[] {
  if (!query.trim()) return []

  const fuse = new Fuse(guests, {
    ...fuseOptions,
    threshold: 0.4,
  })

  const results = fuse.search(query)

  return results.slice(0, limit).map((result) => result.item.fullName)
}
