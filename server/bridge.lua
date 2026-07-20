Bridge = {}

local framework = Config.Framework
if framework == 'auto' then
    if GetResourceState('qbx_core') == 'started' then framework = 'qbx'
    elseif GetResourceState('qb-core') == 'started' then framework = 'qb'
    elseif GetResourceState('es_extended') == 'started' then framework = 'esx'
    else
        print('^3[nexdev_backpacks] No framework detected (qbx_core / qb-core / es_extended) — character names fall back to player names^0')
        framework = 'none'
    end
end
Bridge.Framework = framework

local ESX, QBCore
if framework == 'esx' then
    ESX = exports.es_extended:getSharedObject()
elseif framework == 'qb' then
    QBCore = exports['qb-core']:GetCoreObject()
end

local function getPlayer(src)
    if framework == 'esx' then return ESX.GetPlayerFromId(src) end
    if framework == 'qb' then return QBCore.Functions.GetPlayer(src) end
    if framework == 'qbx' then return exports.qbx_core:GetPlayer(src) end
    return nil
end
Bridge.GetPlayer = getPlayer

function Bridge.GetIdentifier(src)
    local p = getPlayer(src)
    if p then
        if framework == 'esx' then return p.identifier end
        return p.PlayerData.citizenid
    end
    return GetPlayerIdentifierByType(src, 'license') or ('src:%s'):format(src)
end

--- Character (roleplay) name, falling back to the account name.
function Bridge.GetCharName(src)
    local p = getPlayer(src)
    if p then
        if framework == 'esx' then
            local ok, name = pcall(function() return p.getName() end)
            if ok and type(name) == 'string' and #name > 0 then return name end
        else
            local ci = p.PlayerData.charinfo
            if ci and ci.firstname then
                return (('%s %s'):format(ci.firstname, ci.lastname or '')):match('^%s*(.-)%s*$')
            end
        end
    end
    return GetPlayerName(src) or 'Unknown'
end

--- Framework group / ace based admin check. SERVER SIDE ONLY source of truth.
function Bridge.IsAdmin(src)
    if IsPlayerAceAllowed(src, Config.AdminPermission.Ace) then return true end
    for _, g in ipairs(Config.AdminPermission.Groups) do
        if IsPlayerAceAllowed(src, ('group.%s'):format(g)) then return true end
    end
    local p = getPlayer(src)
    if not p then return false end
    local group
    if framework == 'esx' then
        group = p.getGroup()
    elseif framework == 'qb' then
        group = QBCore.Functions.GetPermission(src)
    end
    if type(group) == 'string' then
        for _, g in ipairs(Config.AdminPermission.Groups) do
            if group == g then return true end
        end
    elseif type(group) == 'table' then -- newer qb-core returns a map
        for _, g in ipairs(Config.AdminPermission.Groups) do
            if group[g] then return true end
        end
    end
    return false
end

function Bridge.Notify(src, message, ntype)
    TriggerClientEvent('nexdev_backpacks:client:notify', src, message, ntype or 'inform')
end
