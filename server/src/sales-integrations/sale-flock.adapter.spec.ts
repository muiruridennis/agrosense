import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SaleCategory } from '../sales/enums/sale.enums';
import { SaleFlockRegistry } from '../sales/ports/sale-flock.port';
import { SaleFlockAdapter } from './sale-flock.adapter';

type Status = { flockName: string; hasUnknownWithdrawal?: boolean; eggsBlockedUntil?: string | null; meatBlockedUntil?: string | null } | null;
const build = (status: Status, flockExists = true) => {
  const treatments = { getFlockWithdrawalStatus: jest.fn(async () => status) };
  const flocks = { getFlock: jest.fn(async () => (flockExists ? { id: 'f' } : null)) };
  return { adapter: new SaleFlockAdapter(flocks as never, treatments as never, new SaleFlockRegistry()), treatments, flocks };
};

describe('SaleFlockAdapter', () => {
  it('rejects a flock that is not in the farm', async () => {
    await expect(build(null, false).adapter.assertFlockInFarm('farm', 'flock')).rejects.toBeInstanceOf(NotFoundException);
    await expect(build(null).adapter.assertFlockInFarm('farm', 'flock')).resolves.toBeUndefined();
  });

  it('blocks eggs inside the eggs withdrawal period, with the end date in the message', async () => {
    const { adapter } = build({ flockName: 'Flock A', eggsBlockedUntil: '2026-12-30' });
    await expect(adapter.assertSellable('farm', 'f', SaleCategory.EGGS, '2026-12-20')).rejects.toThrow(/Eggs from Flock A.*2026-12-30/);
  });

  it('blocks birds and meat inside the meat period, but lets eggs through', async () => {
    const { adapter } = build({ flockName: 'Flock A', meatBlockedUntil: '2026-12-30', eggsBlockedUntil: null });
    for (const c of [SaleCategory.BROILERS, SaleCategory.LIVE_BIRDS, SaleCategory.BREEDING_STOCK, SaleCategory.CULLED_ANIMALS, SaleCategory.MEAT]) {
      await expect(adapter.assertSellable('farm', 'f', c, '2026-12-20')).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(adapter.assertSellable('farm', 'f', SaleCategory.EGGS, '2026-12-20')).resolves.toBeUndefined();
  });

  it('an unresolved withdrawal blocks both eggs and meat', async () => {
    const { adapter } = build({ flockName: 'Flock A', hasUnknownWithdrawal: true });
    await expect(adapter.assertSellable('farm', 'f', SaleCategory.EGGS, '2026-12-20')).rejects.toThrow(/unresolved withdrawal/);
    await expect(adapter.assertSellable('farm', 'f', SaleCategory.MEAT, '2026-12-20')).rejects.toThrow(/unresolved withdrawal/);
  });

  it('does not even look up non-food categories', async () => {
    const { adapter, treatments } = build({ flockName: 'Flock A', hasUnknownWithdrawal: true, eggsBlockedUntil: '2099-01-01' });
    for (const c of [SaleCategory.BYPRODUCTS, SaleCategory.MILK, SaleCategory.MAIZE, SaleCategory.MISC]) {
      await expect(adapter.assertSellable('farm', 'f', c, '2026-12-20')).resolves.toBeUndefined();
    }
    expect(treatments.getFlockWithdrawalStatus).not.toHaveBeenCalled();
  });

  it('a flock with no treatments is sellable', async () => {
    await expect(build(null).adapter.assertSellable('farm', 'f', SaleCategory.EGGS, '2026-12-20')).resolves.toBeUndefined();
  });

  it('registers itself with the Sales registry on boot', async () => {
    const registry = new SaleFlockRegistry();
    const a = new SaleFlockAdapter({ getFlock: async () => null } as never, { getFlockWithdrawalStatus: async () => null } as never, registry);
    await expect(registry.assertFlockInFarm('farm', 'f')).rejects.toThrow(/not connected/); // unwired until boot
    a.onModuleInit();
    await expect(registry.assertFlockInFarm('farm', 'f')).rejects.toBeInstanceOf(NotFoundException); // now the real adapter answers
  });
});
