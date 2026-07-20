# nexdev_backpacks

Backpack system for **ox_inventory** with a full in-game admin panel: configure
backpack tiers, blacklist items, browse every backpack stash by character name,
and watch a live activity log of everything the resource does.

## Features

- **Usable backpack items** — each backpack gets its own persistent ox_inventory
  stash, keyed by a unique id stored in the item's metadata. Bags keep their
  contents when dropped, traded or stored.
- **Multiple tiers** — any number of backpack items, each with its own label,
  slot count and max weight, all editable in game.
- **Item blacklist** — blacklisted items (plus optional `weapon_*` blocking and
  backpack-nesting prevention) are rejected by a server-side `swapItems` hook.
  Blocked attempts are logged.
- **Stash browser** — admins search backpacks by character name, identifier or
  bag id and open any bag's stash directly from the panel.
- **Activity logs** — creations, opens, items in/out, blocked attempts, admin
  inspections and config changes, filterable in the UI and persisted to disk.
- **Framework bridge** — auto-detects `qbx_core`, `qb-core` or `es_extended`
  for character names and admin groups; falls back to ace permissions only.

## Dependencies

- [ox_lib](https://github.com/CommunityOx/ox_lib)
- [ox_inventory](https://github.com/CommunityOx/ox_inventory)

## Installation

1. Drop the resource in your resources folder and add to your server.cfg
   **after** ox_lib and ox_inventory:

   ```cfg
   ensure ox_lib
   ensure ox_inventory
   ensure nexdev_backpacks
   ```

2. Add your backpack items to `ox_inventory/data/items.lua`. The
   `server.export` line is what wires the item to this resource:

   ```lua
   ['backpack'] = {
       label = 'Backpack',
       weight = 1000,
       stack = false,
       close = true,
       consume = 0,
       server = {
           export = 'nexdev_backpacks.openBackpack',
       },
   },

   ['duffelbag'] = {
       label = 'Duffel Bag',
       weight = 2000,
       stack = false,
       close = true,
       consume = 0,
       server = {
           export = 'nexdev_backpacks.openBackpack',
       },
   },
   ```

   Any item you add as a tier in the admin panel needs an entry like this
   (`stack = false` is required — each bag carries unique metadata).

3. Give your staff access. Either an ace permission:

   ```cfg
   add_ace group.admin "nexdev_backpacks.admin" allow
   ```

   or membership in one of the framework groups listed in
   `Config.AdminPermission.Groups` (`admin`, `god`, `superadmin` by default).

4. In game, run `/backpacks` to open the admin panel.

## Admin panel

| Tab | What it does |
| --- | --- |
| General | Nested-backpack toggle, weapon blocking, log history size |
| Backpacks | Add/remove tiers, set item name, stash label, slots, max weight |
| Blacklist | Items that can never enter a backpack |
| Stashes | Search every backpack by character name / identifier / bag id, open any stash |
| Logs | Live filterable feed of opens, item movements, blocked attempts, admin views and config changes |

Configuration is stored in `data/settings.json` (managed by the panel — the
values in `config.lua` are only first-start defaults). The backpack registry
and logs live in `data/registry.json` / `data/logs.json`.

Slot/weight changes to a tier apply to each existing bag the next time its
stash is loaded (already-open stashes keep their size until a restart).

## Rebuilding the UI

The NUI is React + Tailwind (same stack as nex_watermark). A production build
is shipped in `web/build`; to rebuild:

```sh
cd web
npm install
npm run build
```
