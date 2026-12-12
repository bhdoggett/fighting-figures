import { describe, expect, it } from 'vitest';
import { CHRISTMAS_ITEMS, grantSeasonal, isChristmasMonth, isThanksgivingWindow, thanksgivingDate, THANKSGIVING_ITEMS } from './seasonal';
import { newProfile, offerPrizes } from './progression';
import { SHOP_ITEMS, getArmor } from './data/shop';
import { getWeapon } from './data/weapons';
import { getCosmetic } from './data/cosmetics';

const d = (s: string) => new Date(`${s}T12:00:00`);

describe('thanksgiving', () => {
  it('is the fourth Thursday of November', () => {
    expect(thanksgivingDate(2026).getDate()).toBe(26);
    expect(thanksgivingDate(2027).getDate()).toBe(25);
    expect(thanksgivingDate(2028).getDate()).toBe(23);
  });

  it('window is 5 days before through 5 days after', () => {
    expect(isThanksgivingWindow(d('2026-11-20'))).toBe(false);
    expect(isThanksgivingWindow(d('2026-11-21'))).toBe(true);
    expect(isThanksgivingWindow(d('2026-11-26'))).toBe(true);
    expect(isThanksgivingWindow(d('2026-12-01'))).toBe(true);
    expect(isThanksgivingWindow(d('2026-12-02'))).toBe(false);
    expect(isThanksgivingWindow(d('2026-07-04'))).toBe(false);
  });

  it('grants the outfit once during the window', () => {
    const { profile, granted } = grantSeasonal(newProfile(), d('2026-11-25'));
    expect(granted.map((g) => g.id).sort()).toEqual([...THANKSGIVING_ITEMS].sort());
    expect(profile.owned.cosmetics).toEqual(expect.arrayContaining(['hat-pilgrim', 'cape-turkey']));
    expect(profile.owned.weapons).toContain('event-cornsword');
    expect(profile.owned.armor).toContain('armor-harvest');
    expect(grantSeasonal(profile, d('2026-11-27')).granted).toEqual([]);
  });

  it('grants nothing outside the window', () => {
    expect(grantSeasonal(newProfile(), d('2026-10-01')).granted).toEqual([]);
  });

  it('items are real and never offered as prizes or in the shop', () => {
    expect(getWeapon('event-cornsword').name).toBe('Cornstalk Sword');
    expect(getCosmetic('hat-pilgrim')?.name).toBe('Pilgrim Hat');
    expect(getCosmetic('cape-turkey')?.name).toBe('Turkey Cape');
    for (let i = 0; i < 100; i++) {
      for (const prize of offerPrizes(newProfile(), 2 + (i % 28), Math.random)) {
        expect(THANKSGIVING_ITEMS).not.toContain(prize.id);
      }
    }
    expect(SHOP_ITEMS.map((s) => s.id)).not.toEqual(expect.arrayContaining(['event-cornsword']));
  });
});

describe('christmas', () => {
  it('starts the day after the Thanksgiving gift ends and runs through December', () => {
    // 2026: Thanksgiving Nov 26, its gift window ends Dec 1.
    expect(isChristmasMonth(d('2026-12-01'))).toBe(false);
    expect(isChristmasMonth(d('2026-12-02'))).toBe(true);
    expect(isChristmasMonth(d('2026-12-31'))).toBe(true);
    expect(isChristmasMonth(d('2027-01-01'))).toBe(false);
    // 2028: Thanksgiving Nov 23, window ends Nov 28, so Christmas still waits for December.
    expect(isChristmasMonth(d('2028-11-30'))).toBe(false);
    expect(isChristmasMonth(d('2028-12-01'))).toBe(true);
  });

  it('grants the christmas outfit in December', () => {
    const { profile, granted } = grantSeasonal(newProfile(), d('2026-12-15'));
    expect(granted.map((g) => g.id).sort()).toEqual([...CHRISTMAS_ITEMS].sort());
    expect(granted.every((g) => g.event === 'Merry Christmas!')).toBe(true);
    expect(profile.owned.cosmetics).toEqual(expect.arrayContaining(['skin-gingerbread', 'hat-reindeer']));
    expect(profile.owned.weapons).toContain('event-candycane');
    expect(getWeapon('event-candycane').name).toBe('Candy Cane Sword');
  });

  it('never gives both holiday gifts on the same day', () => {
    for (const day of ['2026-11-26', '2026-12-01', '2026-12-02', '2027-11-30', '2027-12-01']) {
      const events = new Set(grantSeasonal(newProfile(), d(day)).granted.map((g) => g.event));
      expect(events.size).toBeLessThanOrEqual(1);
    }
  });

  it('christmas items are never prizes', () => {
    for (let i = 0; i < 100; i++) {
      for (const prize of offerPrizes(newProfile(), 2 + (i % 28), Math.random)) {
        expect(CHRISTMAS_ITEMS).not.toContain(prize.id);
      }
    }
  });
});

describe('christmas outfit additions', () => {
  it('has gingerbread armor, a christmas cape, and a santa reindeer hat', () => {
    expect(CHRISTMAS_ITEMS).toEqual(expect.arrayContaining(['armor-gingerbread', 'cape-christmas', 'hat-santa']));
    const a = getArmor('armor-gingerbread');
    expect(a?.name).toBe('Gingerbread Armor');
    expect(a?.hp).toBe(10);
    expect(a?.slow).toBe(0.03);
    expect(getCosmetic('cape-christmas')?.name).toBe('Christmas Cape');
    expect(getCosmetic('hat-santa')?.name).toBe('Santa Reindeer Hat');
    expect(SHOP_ITEMS.map((i) => i.id)).not.toContain('armor-gingerbread');
  });

  it('players who already got the Christmas gift still get the new pieces', () => {
    const p = newProfile();
    p.owned.cosmetics.push('skin-gingerbread', 'hat-reindeer');
    p.owned.weapons.push('event-candycane');
    const { granted } = grantSeasonal(p, d('2026-12-12'));
    expect(granted.map((g) => g.id).sort()).toEqual(['armor-gingerbread', 'cape-christmas', 'hat-santa']);
  });
});

describe('harvest armor', () => {
  it('is a Thanksgiving gift like the Leather Vest, never in the shop', () => {
    expect(THANKSGIVING_ITEMS).toContain('armor-harvest');
    const a = getArmor('armor-harvest');
    expect(a?.name).toBe('Harvest Armor');
    expect(a?.hp).toBe(10);
    expect(a?.slow).toBe(0.03);
    expect(SHOP_ITEMS.map((i) => i.id)).not.toContain('armor-harvest');
  });

  it('players who already got the Thanksgiving gift still get the armor', () => {
    const p = newProfile();
    p.owned.cosmetics.push('hat-pilgrim', 'cape-turkey');
    p.owned.weapons.push('event-cornsword');
    const { granted } = grantSeasonal(p, d('2026-11-27'));
    expect(granted.map((g) => g.id)).toEqual(['armor-harvest']);
  });
});
