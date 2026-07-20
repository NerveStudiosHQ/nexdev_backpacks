fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'nexdev_backpacks'
author 'nex.dev'
description 'Backpack system with in-game admin configuration, stash viewer and live logs (ox_inventory)'
version '1.0.0'

ui_page 'web/build/index.html'

shared_scripts {
    '@ox_lib/init.lua',
    'config.lua',
}

client_scripts {
    'client/main.lua',
}

server_scripts {
    'server/util.lua',
    'server/bridge.lua',
    'server/storage.lua',
    'server/main.lua',
    'server/admin.lua',
}

files {
    'web/build/index.html',
    'web/build/assets/*',
}

dependencies {
    'ox_lib',
    'ox_inventory',
}
