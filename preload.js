const { contextBridge, ipcRenderer } = require('electron');

const on = (ch) => (fn) => ipcRenderer.on(ch, (_e, data) => fn(data));

contextBridge.exposeInMainWorld('api', {
  getTasks: () => ipcRenderer.invoke('tasks:get'),
  login: (token) => ipcRenderer.invoke('auth:login', token),
  logout: () => ipcRenderer.invoke('auth:logout'),
  listBoards: () => ipcRenderer.invoke('boards:list'),
  saveBoards: (ids, all) => ipcRenderer.invoke('boards:save', ids, all),
  setStatus: (args) => ipcRenderer.invoke('tasks:setStatus', args),
  finish: (args) => ipcRenderer.invoke('tasks:finish', args),
  openUrl: (url) => ipcRenderer.invoke('open:url', url),
  sendSuggestion: (text) => ipcRenderer.invoke('suggest:send', text),
  suggestWait: () => ipcRenderer.invoke('suggest:wait'),
  scanHistory: () => ipcRenderer.invoke('history:scan'),
  saveHistory: (png, name) => ipcRenderer.invoke('history:save', png, name),
  onHistory: on('history:updated'),
  newsSeen: (ids) => ipcRenderer.invoke('news:seen', ids),

  // gestão: a esteira do time
  getEsteira: () => ipcRenderer.invoke('gestao:get'),
  gestaoBoards: () => ipcRenderer.invoke('gestao:boards'),
  saveGestaoBoards: (ids) => ipcRenderer.invoke('gestao:saveBoards', ids),
  onUpdate: on('tasks:updated'),

  // janela sem a barra do Windows
  winMin: () => ipcRenderer.invoke('win:min'),
  winMax: () => ipcRenderer.invoke('win:max'),
  winClose: () => ipcRenderer.invoke('win:close'),
  winState: () => ipcRenderer.invoke('win:state'),
  onWinState: on('win:state'),

  // avisos e preferências
  getPrefs: () => ipcRenderer.invoke('prefs:get'),
  setPrefs: (patch) => ipcRenderer.invoke('prefs:set', patch),
  onSound: on('alert:sound'),
  onAlert: on('alert:show'),
  onRemind: on('remind:show'),

  // atualização pelo GitHub
  getUpdate: () => ipcRenderer.invoke('update:get'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateState: on('update:state'),
});
