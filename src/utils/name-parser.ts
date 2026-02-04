// Map of accented characters to their base equivalents
const accentMap: Record<string, string> = {
  // Latin
  'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a', 'æ': 'ae',
  'ç': 'c',
  'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e',
  'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i',
  'ñ': 'n',
  'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o', 'ø': 'o',
  'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u',
  'ý': 'y', 'ÿ': 'y',
  // Uppercase
  'À': 'A', 'Á': 'A', 'Â': 'A', 'Ã': 'A', 'Ä': 'A', 'Å': 'A', 'Æ': 'AE',
  'Ç': 'C',
  'È': 'E', 'É': 'E', 'Ê': 'E', 'Ë': 'E',
  'Ì': 'I', 'Í': 'I', 'Î': 'I', 'Ï': 'I',
  'Ñ': 'N',
  'Ò': 'O', 'Ó': 'O', 'Ô': 'O', 'Õ': 'O', 'Ö': 'O', 'Ø': 'O',
  'Ù': 'U', 'Ú': 'U', 'Û': 'U', 'Ü': 'U',
  'Ý': 'Y', 'Ÿ': 'Y',
}

export function normalizeName(name: string): string {
  return name
    .split('')
    .map((char) => accentMap[char] || char)
    .join('')
    .trim()
}

export function parseFullName(fullName: string): {
  firstName: string
  lastName: string
} {
  const parts = fullName.trim().split(/\s+/)

  if (parts.length === 0) {
    return { firstName: '', lastName: '' }
  }

  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' }
  }

  // Handle common name patterns
  // "Last, First" format
  if (parts[0].endsWith(',')) {
    return {
      lastName: parts[0].replace(',', ''),
      firstName: parts.slice(1).join(' '),
    }
  }

  // Standard "First Middle Last" format - last word is last name
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  }
}

export function formatFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim()
}

export function capitalizeNames(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => {
      // Handle hyphenated names
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join('-')
      }
      // Handle names like McDonald, O'Brien
      const prefixes = ['mc', 'mac', "o'"]
      const lowerWord = word.toLowerCase()
      for (const prefix of prefixes) {
        if (lowerWord.startsWith(prefix)) {
          return (
            prefix.charAt(0).toUpperCase() +
            prefix.slice(1) +
            lowerWord.charAt(prefix.length).toUpperCase() +
            lowerWord.slice(prefix.length + 1)
          )
        }
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    })
    .join(' ')
}
