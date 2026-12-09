import {
  initial,
  pick,
  publicContract,
  publicGrowerAccount,
  publicPlanter,
} from './publicFields';

describe('publicFields', () => {
  describe('initial', () => {
    it('keeps the first letter only', () => {
      expect(initial('Lovelace')).toBe('L');
    });

    it('keeps a letter outside the basic plane whole', () => {
      expect(initial('\u{1D49C}da')).toBe('\u{1D49C}');
    });

    it('keeps an empty name empty', () => {
      expect(initial('')).toBe('');
    });

    it('keeps a missing name as it is', () => {
      expect(initial(null)).toBeNull();
      expect(initial(undefined)).toBeUndefined();
    });
  });

  describe('pick', () => {
    it('keeps only the listed keys and adds no missing key', () => {
      expect(pick({ id: 1, other: 2 }, ['id', 'name'])).toEqual({ id: 1 });
    });
  });

  describe('publicPlanter', () => {
    it('keeps a null family name', () => {
      expect(publicPlanter({ id: 1, last_name: null })).toEqual({
        id: 1,
        last_name: null,
      });
    });
  });

  describe('publicGrowerAccount', () => {
    it('cuts the family name to its first letter', () => {
      expect(publicGrowerAccount({ id: 'a', last_name: 'Hopper' })).toEqual({
        id: 'a',
        last_name: 'H',
      });
    });
  });

  describe('publicContract', () => {
    it('keeps a part that the contract does not have as null', () => {
      expect(
        publicContract({
          id: 'c',
          agreement: null,
          worker: null,
          stakeholder: null,
        }),
      ).toEqual({ id: 'c', agreement: null, worker: null, stakeholder: null });
    });

    it('gives each part the fields of its own list', () => {
      const contract = publicContract({
        id: 'c',
        agreement: { id: 'a', not_public_column: 'x' },
        worker: { id: 'w', last_name: 'Lovelace', not_public_column: 'x' },
        stakeholder: { id: 's', org_name: 'Org', not_public_column: 'x' },
      });

      expect(contract).toEqual({
        id: 'c',
        agreement: { id: 'a' },
        worker: { id: 'w', last_name: 'L' },
        stakeholder: { id: 's', org_name: 'Org' },
      });
    });
  });
});
