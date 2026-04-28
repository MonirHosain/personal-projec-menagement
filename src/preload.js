const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  projects: {
    list: () => ipcRenderer.invoke('projects:list'),
    add: (payload) => ipcRenderer.invoke('projects:add', payload),
    update: (payload) => ipcRenderer.invoke('projects:update', payload)
  },
  finance: {
    list: () => ipcRenderer.invoke('finance:list'),
    add: (payload) => ipcRenderer.invoke('finance:add', payload)
  },
  farm: {
    cattle: {
      list: () => ipcRenderer.invoke('farm:cattle:list'),
      add: (payload) => ipcRenderer.invoke('farm:cattle:add', payload)
    },
    fish: {
      list: () => ipcRenderer.invoke('farm:fish:list'),
      add: (payload) => ipcRenderer.invoke('farm:fish:add', payload)
    }
  },
  construction: {
    list: () => ipcRenderer.invoke('construction:list'),
    add: (payload) => ipcRenderer.invoke('construction:add', payload)
  },
  shop: {
    products: {
      list: () => ipcRenderer.invoke('shop:products:list'),
      add: (payload) => ipcRenderer.invoke('shop:products:add', payload)
    },
    sales: {
      list: () => ipcRenderer.invoke('shop:sales:list'),
      add: (payload) => ipcRenderer.invoke('shop:sales:add', payload)
    }
  },
  dashboard: {
    get: () => ipcRenderer.invoke('dashboard:get')
  },
  backup: {
    exportAll: () => ipcRenderer.invoke('backup:export'),
    importAll: () => ipcRenderer.invoke('backup:import')
  }
});
