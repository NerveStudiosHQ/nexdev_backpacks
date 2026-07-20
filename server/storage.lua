-- JSON persistence: runtime settings (admin-editable), the backpack registry
-- (uid -> owner/last holder metadata) and the activity log. Saves are
-- debounced so hook spam never hammers the disk.

Storage = {}

local FILES = {
    settings = 'data/settings.json',
    registry = 'data/registry.json',
    logs = 'data/logs.json',
}

local function mergeDefaults(saved)
    local d = Config.Defaults
    local out = {
        allowNested = d.allowNested,
        blockWeapons = d.blockWeapons,
        maxLogs = d.maxLogs,
        backpacks = d.backpacks,
        blacklist = d.blacklist,
    }
    if type(saved) ~= 'table' then return out end
    if type(saved.allowNested) == 'boolean' then out.allowNested = saved.allowNested end
    if type(saved.blockWeapons) == 'boolean' then out.blockWeapons = saved.blockWeapons end
    if type(saved.maxLogs) == 'number' then out.maxLogs = saved.maxLogs end
    if type(saved.backpacks) == 'table' and #saved.backpacks > 0 then out.backpacks = saved.backpacks end
    if type(saved.blacklist) == 'table' then out.blacklist = saved.blacklist end
    return out
end

Storage.settings = mergeDefaults(Util.LoadJson(FILES.settings, nil))
Storage.registry = Util.LoadJson(FILES.registry, {})
Storage.logs = Util.LoadJson(FILES.logs, {})

-- json.decode turns {} into an array-less table either way; make sure logs is
-- a plain array so table.insert behaves.
if type(Storage.logs) ~= 'table' then Storage.logs = {} end

local dirty = {}
local function queueSave(key)
    if dirty[key] then return end
    dirty[key] = true
    SetTimeout(2000, function()
        dirty[key] = false
        Util.SaveJson(FILES[key], Storage[key])
    end)
end

function Storage.SaveSettings() queueSave('settings') end
function Storage.SaveRegistry() queueSave('registry') end
function Storage.SaveLogs() queueSave('logs') end

--- Newest-first activity log entry.
---@param entry table { type, actor, actorId, bag, item, count, text }
function Storage.AddLog(entry)
    entry.t = os.time()
    table.insert(Storage.logs, 1, entry)
    local max = Storage.settings.maxLogs or 500
    for i = #Storage.logs, max + 1, -1 do
        table.remove(Storage.logs, i)
    end
    Storage.SaveLogs()
end

function Storage.BagCount()
    local n = 0
    for _ in pairs(Storage.registry) do n = n + 1 end
    return n
end

AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    Util.SaveJson(FILES.settings, Storage.settings)
    Util.SaveJson(FILES.registry, Storage.registry)
    Util.SaveJson(FILES.logs, Storage.logs)
end)
