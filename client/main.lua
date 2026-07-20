-- Thin NUI relay: the panel opens from a server event (admin checked server
-- side) and every data request goes through ox_lib callbacks.

local panelOpen = false

local function closePanel()
    if not panelOpen then return end
    panelOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'nex:closePanel' })
end

RegisterNetEvent('nexdev_backpacks:client:openPanel', function(data)
    panelOpen = true
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'nex:openPanel', data = data })
end)

RegisterNetEvent('nexdev_backpacks:client:notify', function(message, ntype)
    lib.notify({ description = message, type = ntype or 'inform' })
end)

RegisterNUICallback('nex:close', function(_, cb)
    panelOpen = false
    SetNuiFocus(false, false)
    cb({})
end)

RegisterNUICallback('nex:saveSettings', function(data, cb)
    local ok = lib.callback.await('nexdev_backpacks:saveSettings', false, data and data.settings)
    cb(ok == true)
end)

RegisterNUICallback('nex:searchStashes', function(data, cb)
    local results = lib.callback.await('nexdev_backpacks:searchStashes', false, data and data.query or '')
    cb(results or {})
end)

RegisterNUICallback('nex:getLogs', function(_, cb)
    local logs = lib.callback.await('nexdev_backpacks:getLogs', false)
    cb(logs or {})
end)

RegisterNUICallback('nex:clearLogs', function(_, cb)
    local ok = lib.callback.await('nexdev_backpacks:clearLogs', false)
    cb(ok == true)
end)

-- Viewing a stash closes the panel first so ox_inventory can take focus.
RegisterNUICallback('nex:viewStash', function(data, cb)
    closePanel()
    if data and type(data.uid) == 'string' then
        TriggerServerEvent('nexdev_backpacks:viewStash', data.uid)
    end
    cb({})
end)
