import * as migration_20261116_091855_init from './20261116_091855_init';
import * as migration_20261221_171709_add_journal from './20261221_171709_add_journal';

export const migrations = [
  {
    up: migration_20261116_091855_init.up,
    down: migration_20261116_091855_init.down,
    name: '20261116_091855_init',
  },
  {
    up: migration_20261221_171709_add_journal.up,
    down: migration_20261221_171709_add_journal.down,
    name: '20261221_171709_add_journal'
  },
];
