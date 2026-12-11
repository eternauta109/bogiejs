import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
console.log('PRELOAD')
// Custom APIs for renderer
const api = {
  addProductToDB,
  getProductsFromDB,
  deleteProductFromDB,
  updateProductInDB,

  addSupplyToDB,
  getSuppliesFromDB,
  deleteSupplyFromDB,
  updateSupplyInDB,

  addTransactionToDB,
  getTransactionsByDate,
  getTransactionsFromDB,
  deleteTransactionFromDB,
  updateTransactionInDB,
  previewArchiveTransactions,
  archiveTransactions,
  openArchiveFolder,

  login,
  logout,
  addNewUser,
  getUsersFromDB,
  deleteThisManager,

  getPath,
  getOptions
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}

//PRODUCTS
//aggiungi prodotto
async function addProductToDB(args) {
  try {
    const result = await ipcRenderer.invoke('addProductToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addNewEvent:', error)
    throw error
  }
}

async function updateProductInDB(args) {
  try {
    const result = await ipcRenderer.invoke('addProductToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addNewEvent:', error)
    throw error
  }
}

async function deleteProductFromDB(args) {
  try {
    const result = await ipcRenderer.invoke('deleteProductFromDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload delete product:', error)
    throw error
  }
}

async function getProductsFromDB() {
  try {
    const result = await ipcRenderer.invoke('getProductsFromDB')
    return result
  } catch (error) {
    console.error('Errore in preload getProductsFromDB:', error)
    throw error
  }
}

//SUPPLIES
//aggiungi supplie
async function addSupplyToDB(args) {
  try {
    const result = await ipcRenderer.invoke('addSupplyToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addNewEvent:', error)
    throw error
  }
}

async function updateSupplyInDB(args) {
  try {
    const result = await ipcRenderer.invoke('addSupplyToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addNewEvent:', error)
    throw error
  }
}

async function deleteSupplyFromDB(args) {
  try {
    const result = await ipcRenderer.invoke('deleteSupplyFromDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload delete product:', error)
    throw error
  }
}

async function getSuppliesFromDB() {
  try {
    const result = await ipcRenderer.invoke('getSuppliesFromDB')
    return result
  } catch (error) {
    console.error('Errore in preload getSuppliesFromDB:', error)
    throw error
  }
}

//TRANSACTIONS
//aggiungi supplie
async function addTransactionToDB(args) {
  try {
    const result = await ipcRenderer.invoke('addTransactionToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addTransactionToDB:', error)
    throw error
  }
}

async function updateTransactionInDB(args) {
  try {
    const result = await ipcRenderer.invoke('addTransactionToDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload addTransactionToDB:', error)
    throw error
  }
}

async function deleteTransactionFromDB(args) {
  try {
    const result = await ipcRenderer.invoke('deleteTransactionFromDB', args)
    return result
  } catch (error) {
    console.error('Errore in preload deleteTransactionFromDB:', error)
    throw error
  }
}

async function getTransactionsFromDB() {
  try {
    const result = await ipcRenderer.invoke('getTransactionsFromDB')
    return result
  } catch (error) {
    console.error('Errore in preload getTransactionsFromDB:', error)
    throw error
  }
}

async function getTransactionsByDate(date) {
  try {
    const result = await ipcRenderer.invoke('getTransactionsByDate', date)
    return result
  } catch (error) {
    console.error('Errore in preload getTransactionsFromDB:', error)
    throw error
  }
}

//ARCHIVIAZIONE TRANSAZIONI (solo admin, tm, manager: il controllo è nel main)
async function previewArchiveTransactions(beforeDate) {
  return await ipcRenderer.invoke('previewArchiveTransactions', beforeDate)
}

async function archiveTransactions(beforeDate) {
  return await ipcRenderer.invoke('archiveTransactions', beforeDate)
}

async function openArchiveFolder(folder) {
  return await ipcRenderer.invoke('openArchiveFolder', folder)
}

//PATH
async function getPath() {
  const retPath = await ipcRenderer.invoke('getPath')
  return retPath
}

//MANAGERS ACTIONS
//login actions
async function login({ userName, password }) {
  try {
    const result = await ipcRenderer.invoke('login', { userName, password })
    return result
  } catch (error) {
    console.error('Errore in preload login:', error)
    throw error
  }
}

async function logout() {
  try {
    await ipcRenderer.invoke('logout')
  } catch (error) {
    console.error('Errore in preload logout:', error)
  }
}

async function addNewUser(user) {
  try {
    await ipcRenderer.invoke('addNewUser', user)
    return
  } catch (error) {
    console.error('Errore in preload registerUser:', error)
    throw error
  }
}

async function getUsersFromDB(user) {
  try {
    const users = await ipcRenderer.invoke('getUsersFromDB', user)
    return users
  } catch (error) {
    console.error('Errore in preload getUsersFromDB:', error)
    throw error
  }
}

async function deleteThisManager(userId) {
  try {
    await ipcRenderer.invoke('deleteThisManager', userId)
  } catch (error) {
    console.error('Errore in preload deleteThisManager:', error)
    throw error
  }
}

//ACTION OPTIONS
//carica le opzioni
async function getOptions() {
  try {
    const returnOptions = await ipcRenderer.invoke('getOptions')

    return returnOptions
  } catch (error) {
    console.error('Errore in preload getOptions:', error)
    throw error
  }
}
