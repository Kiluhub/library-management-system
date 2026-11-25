import { calculateFine } from './fine-calculator'

describe('calculateFine', () => {
  const dueDate = new Date('2026-11-20T00:00:00Z')

  it('returns zero when a book is returned on time', () => {
    const returnDate = new Date('2026-11-20T00:00:00Z')

    expect(calculateFine(dueDate, returnDate, 50)).toBe(0)
  })

  it('calculates a fine for a late return', () => {
    const returnDate = new Date('2026-11-23T00:00:00Z')

    expect(calculateFine(dueDate, returnDate, 50)).toBe(150)
  })
})