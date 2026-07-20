-- Core backpack logic: usable item export, per-bag ox_inventory stashes,
-- blacklist enforcement via inventory hooks, and activity logging.

math.randomseed(os.time())

local ox = exports.ox_inventory

local function stashId(uid)
    return Config.StashPrefix .. uid
end

--- Tier config for a backpack item name (nil when the item isn't a backpack).
local function getTier(itemName)
    for _, b in ipairs(Storage.settings.backpacks) do
        if b.item == itemName then return b end
    end
    return nil
end

local function isBlacklisted(itemName)
    itemName = itemName:lower()
    for _, name in ipairs(Storage.settings.blacklist) do
        if name == itemName then return true end
    end
    return false
end

--- Human label for an item (falls back to the raw name).
local function itemLabel(name)
    local ok, item = pcall(function() return ox:Items(name) end)
    if ok and item and item.label then return item.label end
    return name
end

local function registerBag(uid, tier)
    ox:RegisterStash(stashId(uid), tier.label, tier.slots, tier.maxWeight, false)
end

--- (Re-)register every known bag; called on start and after settings change
--- so slot/weight edits apply to future opens.
local function registerAllBags()
    for uid, entry in pairs(Storage.registry) do
        local tier = getTier(entry.item) or { label = 'Backpack', slots = 20, maxWeight = 20000 }
        registerBag(uid, tier)
    end
end
RegisterAllBags = registerAllBags -- used by admin.lua after a settings save

CreateThread(registerAllBags)

-- ── Usable item ─────────────────────────────────────────────────────────────
-- All backpack items share this export:
--   server = { export = 'nexdev_backpacks.openBackpack' }
exports('openBackpack', function(event, item, inventory, slot)
    if event ~= 'usingItem' then return end

    local src = inventory.id
    local tier = getTier(item.name)
    if not tier then return false end

    local slotData = ox:GetSlot(src, slot)
    if not slotData then return false end

    local md = slotData.metadata or {}
    local ident = Bridge.GetIdentifier(src)
    local charName = Bridge.GetCharName(src)

    if not md.uid then
        md.uid = Util.Token()
        ox:SetMetadata(src, slot, md)
    end

    local entry = Storage.registry[md.uid]
    if not entry then
        entry = {
            owner = ident,
            name = charName,
            item = item.name,
            created = os.time(),
        }
        Storage.registry[md.uid] = entry
        Storage.AddLog({
            type = 'create',
            actor = charName,
            actorId = ident,
            bag = md.uid,
            item = item.name,
            text = ('%s created a new %s'):format(charName, tier.label),
        })
    end

    -- Track the current holder so admins can find bags by character name even
    -- after the bag changes hands.
    entry.name = charName
    entry.holder = ident
    entry.item = item.name
    entry.lastUsed = os.time()
    Storage.SaveRegistry()

    registerBag(md.uid, tier)

    Storage.AddLog({
        type = 'open',
        actor = charName,
        actorId = ident,
        bag = md.uid,
        item = item.name,
        text = ('%s opened their %s'):format(charName, tier.label),
    })

    local uid = md.uid
    SetTimeout(50, function()
        ox:forceOpenInventory(src, 'stash', stashId(uid))
    end)

    return false -- never consume the item
end)

-- ── Blacklist enforcement + movement logging ────────────────────────────────
local function isBagId(invId)
    return type(invId) == 'string' and invId:sub(1, #Config.StashPrefix) == Config.StashPrefix
end

ox:registerHook('swapItems', function(payload)
    local intoBag = isBagId(payload.toInventory)
    local fromBag = isBagId(payload.fromInventory)
    if not intoBag and not fromBag then return end

    local moved = payload.fromSlot
    local itemName = moved and moved.name or ''
    local count = payload.count or (moved and moved.count) or 1
    local src = payload.source
    local charName = src and Bridge.GetCharName(src) or 'Unknown'
    local ident = src and Bridge.GetIdentifier(src) or ''

    -- Enforce the blacklist on anything entering a bag (including bag→bag
    -- moves); reshuffling slots inside the same bag is always allowed.
    local sameBag = intoBag and fromBag and payload.toInventory == payload.fromInventory
    if intoBag and not sameBag then
        local blockedReason
        if isBlacklisted(itemName) then
            blockedReason = 'blacklisted item'
        elseif getTier(itemName) and not Storage.settings.allowNested then
            blockedReason = 'backpack nesting disabled'
        elseif Storage.settings.blockWeapons and itemName:lower():sub(1, 7) == 'weapon_' then
            blockedReason = 'weapons blocked'
        end

        if blockedReason then
            if src then
                Bridge.Notify(src, ('You can\'t put %s in a backpack'):format(itemLabel(itemName)), 'error')
            end
            Storage.AddLog({
                type = 'blocked',
                actor = charName,
                actorId = ident,
                bag = payload.toInventory:sub(#Config.StashPrefix + 1),
                item = itemName,
                count = count,
                text = ('%s tried to put %dx %s into a backpack (%s)')
                    :format(charName, count, itemLabel(itemName), blockedReason),
            })
            return false
        end
    end

    -- Log real movements in/out (not slot shuffles inside the same bag).
    if sameBag then return end

    local bagInv = intoBag and payload.toInventory or payload.fromInventory
    Storage.AddLog({
        type = 'item',
        actor = charName,
        actorId = ident,
        bag = bagInv:sub(#Config.StashPrefix + 1),
        item = itemName,
        count = count,
        text = ('%s %s %dx %s %s a backpack')
            :format(charName, intoBag and 'put' or 'took', count, itemLabel(itemName), intoBag and 'into' or 'out of'),
    })
end, {
    print = false,
    inventoryFilter = { '^' .. Config.StashPrefix },
})
