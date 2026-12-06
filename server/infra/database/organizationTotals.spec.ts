import log from 'loglevel';
import {
  forgetOrganizationTotals,
  getOrganizationTotal,
  noteWalkFindsTooFew,
} from './organizationTotals';

describe('organizationTotals', () => {
  afterEach(() => {
    forgetOrganizationTotals();
    jest.restoreAllMocks();
  });

  it('keeps a total of 100,000 or more, so the next call does not count again', async () => {
    const count = jest.fn().mockResolvedValue(3285671);

    const first = await getOrganizationTotal(178, count);
    const second = await getOrganizationTotal(178, count);

    expect(first.total).toBe(3285671);
    expect(second.total).toBe(3285671);
    expect(count).toHaveBeenCalledTimes(1);
  });

  it('does not keep a total below 100,000, so each call counts', async () => {
    const count = jest.fn().mockResolvedValue(99999);

    const first = await getOrganizationTotal(1994, count);
    const second = await getOrganizationTotal(1994, count);

    expect(first.total).toBe(99999);
    expect(second.total).toBe(99999);
    expect(count).toHaveBeenCalledTimes(2);
  });

  it('shares one count among calls at the same time', async () => {
    let finish: (total: number) => void = () => undefined;
    const count = jest.fn(
      () =>
        new Promise<number>((resolve) => {
          finish = resolve;
        }),
    );

    const first = getOrganizationTotal(178, count);
    const second = getOrganizationTotal(178, count);
    finish(3285671);

    expect((await first).total).toBe(3285671);
    expect((await second).total).toBe(3285671);
    expect(count).toHaveBeenCalledTimes(1);
  });

  it('does not keep a failed count: the call fails, and the next call counts again', async () => {
    const count = jest
      .fn()
      .mockRejectedValueOnce(new Error('connection lost'))
      .mockResolvedValueOnce(3285671);

    await expect(getOrganizationTotal(178, count)).rejects.toThrow(
      'connection lost',
    );
    const next = await getOrganizationTotal(178, count);

    expect(next.total).toBe(3285671);
    expect(count).toHaveBeenCalledTimes(2);
  });

  describe('an entry older than 24 hours', () => {
    const start = Date.UTC(2026, 11, 6, 3, 0, 0);
    const day = 24 * 60 * 60 * 1000;
    let now: jest.SpyInstance<number, []>;
    // Lets the promises of a background count finish.
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    beforeEach(() => {
      now = jest.spyOn(Date, 'now').mockReturnValue(start);
    });

    it('is fresh up to 24 hours: no new count', async () => {
      const count = jest.fn().mockResolvedValue(3285671);
      await getOrganizationTotal(178, count);

      now.mockReturnValue(start + day - 1);
      await getOrganizationTotal(178, count);
      await settle();

      expect(count).toHaveBeenCalledTimes(1);
    });

    it('gives the old total at once and starts one count in the background', async () => {
      let finish: (total: number) => void = () => undefined;
      const count = jest
        .fn()
        .mockResolvedValueOnce(3285671)
        .mockImplementationOnce(
          () =>
            new Promise<number>((resolve) => {
              finish = resolve;
            }),
        );
      await getOrganizationTotal(178, count);
      now.mockReturnValue(start + day);

      const old = await getOrganizationTotal(178, count);
      const again = await getOrganizationTotal(178, count);

      expect(old.total).toBe(3285671);
      expect(again.total).toBe(3285671);
      expect(count).toHaveBeenCalledTimes(2);
      expect(count).toHaveBeenNthCalledWith(1, false);
      expect(count).toHaveBeenNthCalledWith(2, true);

      finish(3290000);
      await settle();
      const fresh = await getOrganizationTotal(178, count);

      expect(fresh.total).toBe(3290000);
      expect(count).toHaveBeenCalledTimes(2);
    });

    it('keeps the old total when the background count fails, logs it, and tries again after 5 minutes', async () => {
      const warn = jest.spyOn(log, 'warn').mockImplementation(() => undefined);
      const count = jest
        .fn()
        .mockResolvedValueOnce(3285671)
        .mockRejectedValueOnce(
          Object.assign(
            new Error('canceling statement due to statement timeout'),
            {
              code: '57014',
            },
          ),
        )
        .mockResolvedValueOnce(3290000);
      await getOrganizationTotal(178, count);
      now.mockReturnValue(start + day);

      await getOrganizationTotal(178, count);
      await settle();

      expect(warn).toHaveBeenCalledWith(
        expect.stringMatching(/organization 178.*kept total 3285671/),
      );
      now.mockReturnValue(start + day + 5 * 60 * 1000 - 1);
      const stillOld = await getOrganizationTotal(178, count);
      await settle();
      expect(stillOld.total).toBe(3285671);
      expect(count).toHaveBeenCalledTimes(2);

      now.mockReturnValue(start + day + 5 * 60 * 1000);
      await getOrganizationTotal(178, count);
      await settle();
      const fresh = await getOrganizationTotal(178, count);
      expect(count).toHaveBeenCalledTimes(3);
      expect(fresh.total).toBe(3290000);
    });

    it('keeps the note of a short walk until the next count', async () => {
      const count = jest.fn().mockResolvedValue(425670);
      await getOrganizationTotal(2005, count);
      noteWalkFindsTooFew(2005);

      const noted = await getOrganizationTotal(2005, count);
      now.mockReturnValue(start + day);
      await getOrganizationTotal(2005, count);
      await settle();
      const recounted = await getOrganizationTotal(2005, count);

      expect(noted.walkFindsTooFew).toBe(true);
      expect(recounted.walkFindsTooFew).toBe(false);
      expect(count).toHaveBeenCalledTimes(2);
    });

    it('removes the entry when the background count is below 100,000', async () => {
      const count = jest
        .fn()
        .mockResolvedValueOnce(150000)
        .mockResolvedValueOnce(90000)
        .mockResolvedValueOnce(90001);
      await getOrganizationTotal(1333, count);
      now.mockReturnValue(start + day);

      await getOrganizationTotal(1333, count);
      await settle();
      const next = await getOrganizationTotal(1333, count);

      expect(next.total).toBe(90001);
      expect(count).toHaveBeenCalledTimes(3);
      expect(count).toHaveBeenNthCalledWith(3, false);
    });
  });
});
