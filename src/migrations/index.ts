import * as migration_20261220_045558_seed_and_link_categories from './20261220_045558_seed_and_link_categories';

export const migrations = [
  {
    up: migration_20261220_045558_seed_and_link_categories.up,
    down: migration_20261220_045558_seed_and_link_categories.down,
    name: '20261220_045558_seed_and_link_categories'
  },
];
