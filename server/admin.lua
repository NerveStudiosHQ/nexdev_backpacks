-- Admin panel API. Every callback/event validates admin server side.

local ox = exports.ox_inventory

local function panelData()
    return {
        settings = Storage.settings,
        stats = {
            bags = Storage.BagCount(),
            logs = #Storage.logs,
        },
    }
end

RegisterCommand(Config.Command, function(src)
    if src == 0 then return end
    if not Bridge.IsAdmin(src) then
        Bridge.Notify(src, 'You are not allowed to do that', 'error')
        return
    end
    TriggerClientEvent('nexdev_backpacks:client:openPanel', src, panelData())
end, false)

-- ── Settings ────────────────────────────────────────────────────────────────
local function sanitizeSettings(s)
    if type(s) ~= 'table' then return nil end
    local out = {
        allowNested = s.allowNested == true,
        blockWeapons = s.blockWeapons == true,
        maxLogs = Util.Clamp(math.floor(tonumber(s.maxLogs) or 500), 50, 5000),
        backpacks = {},
        blacklist = {},
    }

    local seenTier = {}
    for _, b in ipairs(type(s.backpacks) == 'table' and s.backpacks or {}) do
        local item = tostring(b.item or ''):lower():gsub('%s+', '')
        if item ~= '' and not seenTier[item] then
            seenTier[item] = true
            out.backpacks[#out.backpacks + 1] = {
                item = item,
                label = tostring(b.label or item):sub(1, 40),
                slots = Util.Clamp(math.floor(tonumber(b.slots) or 20), 1, 250),
                maxWeight = Util.Clamp(math.floor(tonumber(b.maxWeight) or 20000), 1000, 1000000),
            }
        end
    end

    local seenItem = {}
    for _, name in ipairs(type(s.blacklist) == 'table' and s.blacklist or {}) do
        name = tostring(name):lower():gsub('%s+', '')
        if name ~= '' and not seenItem[name] then
            seenItem[name] = true
            out.blacklist[#out.blacklist + 1] = name
        end
    end

    if #out.backpacks == 0 then return nil end
    return out
end

lib.callback.register('nexdev_backpacks:saveSettings', function(src, settings)
    if not Bridge.IsAdmin(src) then return false end
    local clean = sanitizeSettings(settings)
    if not clean then return false end

    Storage.settings = clean
    Storage.SaveSettings()
    RegisterAllBags()

    Storage.AddLog({
        type = 'config',
        actor = Bridge.GetCharName(src),
        actorId = Bridge.GetIdentifier(src),
        text = ('%s updated the backpack configuration'):format(Bridge.GetCharName(src)),
    })
    return true
end)

-- ── Stash browser ───────────────────────────────────────────────────────────
lib.callback.register('nexdev_backpacks:searchStashes', function(src, query)
    if not Bridge.IsAdmin(src) then return {} end
    query = tostring(query or ''):lower()

    local results = {}
    for uid, e in pairs(Storage.registry) do
        local match = query == ''
            or (e.name or ''):lower():find(query, 1, true)
            or (e.owner or ''):lower():find(query, 1, true)
            or uid:lower():find(query, 1, true)
        if match then
            results[#results + 1] = {
                uid = uid,
                name = e.name or 'Unknown',
                owner = e.owner or '',
                item = e.item or '',
                created = e.created,
                lastUsed = e.lastUsed,
            }
        end
    end

    table.sort(results, function(a, b)
        return (a.lastUsed or a.created or 0) > (b.lastUsed or b.created or 0)
    end)
    -- Cap the payload; the search box narrows it down.
    for i = #results, 51, -1 do results[i] = nil end
    return results
end)

RegisterNetEvent('nexdev_backpacks:viewStash', function(uid)
    local src = source
    if not Bridge.IsAdmin(src) then return end
    if type(uid) ~= 'string' then return end

    local entry = Storage.registry[uid]
    if not entry then
        Bridge.Notify(src, 'That backpack no longer exists', 'error')
        return
    end

    Storage.AddLog({
        type = 'admin',
        actor = Bridge.GetCharName(src),
        actorId = Bridge.GetIdentifier(src),
        bag = uid,
        text = ('%s inspected %s\'s backpack (%s)'):format(Bridge.GetCharName(src), entry.name or 'Unknown', uid),
    })

    ox:forceOpenInventory(src, 'stash', Config.StashPrefix .. uid)
end)

-- ── Logs ────────────────────────────────────────────────────────────────────
lib.callback.register('nexdev_backpacks:getLogs', function(src)
    if not Bridge.IsAdmin(src) then return {} end
    -- Send at most 300 entries; the UI filters locally.
    local out = {}
    for i = 1, math.min(#Storage.logs, 300) do
        out[i] = Storage.logs[i]
    end
    return out
end)

lib.callback.register('nexdev_backpacks:clearLogs', function(src)
    if not Bridge.IsAdmin(src) then return false end
    Storage.logs = {}
    Storage.AddLog({
        type = 'config',
        actor = Bridge.GetCharName(src),
        actorId = Bridge.GetIdentifier(src),
        text = ('%s cleared the backpack logs'):format(Bridge.GetCharName(src)),
    })
    return true
end)
