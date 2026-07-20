Util = {}

function Util.Debug(msg)
    if Config.Debug then
        print(('^5[nexdev_backpacks]^0 %s'):format(msg))
    end
end

function Util.Clamp(v, min, max)
    if v < min then return min end
    if v > max then return max end
    return v
end

---@param file string path relative to the resource root
---@param fallback any returned when the file is missing or invalid JSON
function Util.LoadJson(file, fallback)
    local raw = LoadResourceFile(GetCurrentResourceName(), file)
    if not raw or raw == '' then return fallback end
    local ok, data = pcall(json.decode, raw)
    if not ok or type(data) ~= 'table' then
        print(('^1[nexdev_backpacks] failed to parse %s, using defaults^0'):format(file))
        return fallback
    end
    return data
end

function Util.SaveJson(file, data)
    SaveResourceFile(GetCurrentResourceName(), file, json.encode(data), -1)
end

--- 12 hex chars, unique enough for a stash id.
function Util.Token()
    return ('%08x%04x'):format(math.random(0, 0xffffffff), math.random(0, 0xffff))
end
