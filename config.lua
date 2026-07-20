Config = {
    -- 'auto' | 'esx' | 'qb' | 'qbx' | 'none'
    Framework = 'auto',

    Debug = false,

    -- Chat command that opens the admin panel (admin only, checked server side).
    Command = 'backpacks',

    -- Server side admin check: ace permission OR framework group.
    AdminPermission = {
        Ace = 'nexdev_backpacks.admin',
        Groups = { 'admin', 'god', 'superadmin' },
    },

    -- Every backpack gets its own ox_inventory stash: <StashPrefix><uid>.
    StashPrefix = 'nexdev_bag_',

    -- Defaults written to data/settings.json on first start. After that the
    -- in-game admin panel is the source of truth — these are never re-applied.
    Defaults = {
        -- Allow putting a backpack inside another backpack.
        allowNested = false,
        -- Block any item whose name starts with "weapon_" from entering bags.
        blockWeapons = false,
        -- How many log entries to keep (oldest are dropped).
        maxLogs = 500,

        -- Backpack tiers. `item` must exist in ox_inventory/data/items.lua
        -- with `server.export = 'nexdev_backpacks.openBackpack'` (see README).
        -- maxWeight is in grams (ox_inventory convention).
        backpacks = {
            { item = 'backpack', label = 'Backpack', slots = 20, maxWeight = 20000 },
            { item = 'duffelbag', label = 'Duffel Bag', slots = 35, maxWeight = 40000 },
        },

        -- Item names that can never be placed inside a backpack.
        blacklist = { 'money', 'black_money', 'markedbills' },
    },
}
